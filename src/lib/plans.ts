/**
 * Free / Pro plan definitions + server-side quota checks.
 *
 * Costs on Cloudflare are near zero for HTML storage — the limits exist to
 * prevent abuse and to give a reason to upgrade:
 *   free: 2 MB per file, max 10 pages, 20 MB total
 *   pro : 25 MiB per file, unlimited pages, 2 GB total (fair use)
 * Pro also unlocks link expiry, access passwords (and custom domains later).
 */
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";
import type { Env } from "../env";

export type Plan = "free" | "pro";

export interface PlanLimits {
  pro: boolean;
  maxFileBytes: number;
  maxPages: number;
  /** Fair-use total storage across the user's pages. */
  maxTotalBytes: number;
}

const MB = 1024 * 1024;

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { pro: false, maxFileBytes: 2 * MB, maxPages: 10, maxTotalBytes: 20 * MB },
  pro: { pro: true, maxFileBytes: 25 * MB, maxPages: Number.POSITIVE_INFINITY, maxTotalBytes: 2 * 1024 * MB },
};

export const PRO_ONLY_FEATURES = ["password", "expiresAt", "customDomain"] as const;

export function normalizePlan(v: unknown): Plan {
  return v === "pro" ? "pro" : "free";
}

export async function getUserPlan(env: Env, userId: string): Promise<Plan> {
  const db = getDb(env);
  const row = await db.select({ plan: schema.user.plan }).from(schema.user).where(eq(schema.user.id, userId)).get();
  return normalizePlan(row?.plan);
}

export interface QuotaUsage {
  plan: Plan;
  limits: PlanLimits;
  pages: number;
  totalBytes: number;
}

export async function getUsage(env: Env, userId: string): Promise<QuotaUsage> {
  const db = getDb(env);
  const [uRow, rows] = await Promise.all([
    db.select({ plan: schema.user.plan }).from(schema.user).where(eq(schema.user.id, userId)).get(),
    db.select({ size: schema.page.size }).from(schema.page).where(eq(schema.page.userId, userId)).all(),
  ]);
  const plan = normalizePlan(uRow?.plan);
  return {
    plan,
    limits: PLAN_LIMITS[plan],
    pages: rows.length,
    totalBytes: rows.reduce((a, r) => a + (Number(r.size) || 0), 0),
  };
}

export type QuotaResult =
  | { ok: true; plan: Plan; limits: PlanLimits }
  | {
      ok: false;
      status: 403;
      error: "limit_exceeded";
      code: "file_too_large" | "too_many_pages" | "total_storage";
      plan: Plan;
      limit: number;
      message: string;
    };

const mb = (n: number) => `${(n / MB).toFixed(2).replace(/\.?0+$/, "")} MB`;

/**
 * Server-side quota check for creating or replacing a page.
 * `newBytes` = UTF-8 byte length of the HTML content; `oldBytes` = size of the
 * page being replaced (0 for a new page).
 */
export async function checkQuota(
  env: Env,
  userId: string,
  opts: { newBytes: number; oldBytes?: number; isNewPage: boolean },
): Promise<QuotaResult> {
  const usage = await getUsage(env, userId);
  const { plan, limits } = usage;
  const oldBytes = opts.oldBytes ?? 0;
  const pro = plan === "pro";
  // Grandfather existing usage: a page already above the limit may still be
  // saved as long as it does not grow; same for a user above the total quota.
  const effectiveFileLimit = Math.max(limits.maxFileBytes, oldBytes);
  const effectiveTotalLimit = Math.max(limits.maxTotalBytes, usage.totalBytes);

  if (opts.newBytes > effectiveFileLimit) {
    return {
      ok: false,
      status: 403,
      error: "limit_exceeded",
      code: "file_too_large",
      plan,
      limit: limits.maxFileBytes,
      message: `File is ${mb(opts.newBytes)} — the ${plan} plan allows ${mb(limits.maxFileBytes)} per page.${pro ? "" : " Upgrade to Pro for 25 MB pages."}`,
    };
  }
  if (opts.isNewPage && usage.pages >= limits.maxPages) {
    return {
      ok: false,
      status: 403,
      error: "limit_exceeded",
      code: "too_many_pages",
      plan,
      limit: limits.maxPages,
      message: `The ${plan} plan allows ${limits.maxPages} pages.${pro ? "" : " Upgrade to Pro for unlimited pages."}`,
    };
  }
  const nextTotal = usage.totalBytes - oldBytes + opts.newBytes;
  if (nextTotal > effectiveTotalLimit) {
    return {
      ok: false,
      status: 403,
      error: "limit_exceeded",
      code: "total_storage",
      plan,
      limit: limits.maxTotalBytes,
      message: `Total storage would be ${mb(nextTotal)} — the ${plan} plan allows ${mb(limits.maxTotalBytes)}.${pro ? "" : " Upgrade to Pro for 2 GB."}`,
    };
  }
  return { ok: true, plan, limits };
}

/** Byte length of HTML content as stored (UTF-8). */
export function byteLength(content: string): number {
  return new TextEncoder().encode(content).length;
}

export interface ProFieldSpec {
  expiresAt?: number | null;
  password?: string | null;
}

export type ProFieldResult =
  | { ok: true; fields: ProFieldSpec }
  | { ok: false; status: 400 | 403; error: string; code: string; message: string };

/**
 * Validate optional Pro-only link controls in a request body.
 *  - expiresAt: null/"" clears; otherwise epoch ms in the future (≤10 years).
 *  - password:  null/"" clears; otherwise 4–128 chars (hashed by the caller
 *               with the page id).
 * Free-plan users get 403 upgrade_required when trying to SET either control;
 * clearing is always allowed.
 */
export function validateProFields(body: Record<string, unknown>, plan: Plan): ProFieldResult {
  const fields: ProFieldSpec = {};
  const pro = plan === "pro";

  if ("expiresAt" in body && body.expiresAt !== undefined) {
    const v = body.expiresAt;
    if (v === null || v === "") {
      fields.expiresAt = null;
    } else {
      const n = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(n) || n <= Date.now()) {
        return { ok: false, status: 400, error: "invalid_expiry", code: "invalid_expiry", message: "expiresAt must be a future epoch-ms timestamp or null." };
      }
      if (n > Date.now() + 10 * 365 * 86400000) {
        return { ok: false, status: 400, error: "invalid_expiry", code: "invalid_expiry", message: "expiresAt is too far in the future (max 10 years)." };
      }
      if (!pro) {
        return { ok: false, status: 403, error: "upgrade_required", code: "pro_only_expiry", message: "Expiring links are a Pro feature. Upgrade to set an expiry date." };
      }
      fields.expiresAt = Math.round(n);
    }
  }

  if ("password" in body && body.password !== undefined) {
    const v = body.password;
    if (v === null || v === "") {
      fields.password = null;
    } else {
      if (typeof v !== "string" || v.length < 4 || v.length > 128) {
        return { ok: false, status: 400, error: "invalid_password", code: "invalid_password", message: "password must be a string of 4–128 characters (or null to clear)." };
      }
      if (!pro) {
        return { ok: false, status: 403, error: "upgrade_required", code: "pro_only_password", message: "Password-protected links are a Pro feature. Upgrade to require a password." };
      }
      fields.password = v;
    }
  }

  return { ok: true, fields };
}
