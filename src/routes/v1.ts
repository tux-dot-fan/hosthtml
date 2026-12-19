/**
 * Public REST API at /api/v1/*.
 *
 * Authentication: `Authorization: Bearer <token>` OR `X-API-Key: <token>`.
 * Tokens are looked up by SHA-256 hash against api_token.hash; revoked or
 * unknown tokens return 401. Successful auth best-effort updates lastUsedAt.
 */
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { ulid } from "ulid";
import { getDb } from "../db";
import * as schema from "../db/schema";
import { deleteCover, deleteHtml, putCover, putHtml } from "../lib/storage";
import type { Env } from "../env";
import { findActiveToken, touchToken } from "../lib/api-keys";
import { findActiveAgent, rateLimitRegistration, registerAgent, touchAgent } from "../lib/agents";
import { getSimplePageStats, recordDemand } from "../lib/page-stats";
import { byteLength, checkQuota, getUserPlan, validateProFields } from "../lib/plans";
import { hashPagePassword } from "../lib/page-guard";
import { scanPageContent } from "../lib/content-scan";

interface AuthedUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  /** "user" for a human API key, "agent" for a self-registered agent. */
  kind: "user" | "agent";
}

function extractBearer(req: { header: (n: string) => string | undefined }): string | null {
  const auth = req.header("authorization") || req.header("Authorization");
  if (auth) {
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (m) return m[1].trim();
  }
  const x = req.header("x-api-key") || req.header("X-API-Key");
  if (x) return x.trim();
  return null;
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "page"
  );
}

/** Normalize a user-supplied subdomain; empty string means "auto". */
function normalizeSubdomain(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Auto-generate a globally-unique subdomain from `base` (title). On collision it
 * appends -1, -2… Used only when the caller did NOT explicitly request one.
 */
async function uniqueSubdomain(db: ReturnType<typeof getDb>, base: string, excludeId?: string): Promise<string> {
  let candidate = slugify(base).slice(0, 40) || "page";
  let n = 0;
  for (;;) {
    const existing = await db.select().from(schema.page).where(eq(schema.page.subdomain, candidate)).get();
    if (!existing || (excludeId && existing.id === excludeId)) return candidate;
    n++;
    candidate = (slugify(base).slice(0, 34) || "page") + "-" + n;
  }
}

/**
 * Resolve a subdomain for a page.
 *  - If the caller supplied one, normalize it and return it only if free;
 *    otherwise return { conflict: true } (409). Empty/auto → { auto: unique }.
 */
async function resolveSubdomain(
  db: ReturnType<typeof getDb>,
  supplied: string,
  fallbackBase: string,
  excludeId?: string,
): Promise<{ value: string; conflict?: boolean }> {
  const want = normalizeSubdomain(supplied);
  if (!want) {
    return { value: await uniqueSubdomain(db, fallbackBase, excludeId) };
  }
  const existing = await db.select().from(schema.page).where(eq(schema.page.subdomain, want)).get();
  if (existing && existing.id !== excludeId) {
    return { value: want, conflict: true };
  }
  return { value: want };
}

function pageRowToJson(row: typeof schema.page.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    subdomain: row.subdomain,
    cover: row.cover,
    description: row.description,
    size: row.size,
    isPublic: row.isPublic,
    expiresAt: row.expiresAt ?? null,
    hasPassword: !!row.passwordHash,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    url: row.subdomain ? `https://${row.subdomain}.hosthtml.online` : `/p/${row.id}`,
  };
}

interface AuthCtx {
  _authedUser?: AuthedUser;
  _tokenId?: string;
  _agentId?: string;
}

export function createV1Api() {
  const api = new Hono<{ Bindings: Env }>();

  // Optional auth: parse a Bearer/API-key token if present. Public endpoints
  // (e.g. /agent/register) don't need one; protected endpoints check _authedUser.
  api.use("*", async (c, next) => {
    const raw = extractBearer(c.req);
    if (!raw) return next(); // anonymous / public endpoint

    const ctx = c as unknown as AuthCtx;
    const user = await findActiveToken(c.env, raw);
    if (user) {
      ctx._authedUser = {
        id: user.user.id,
        email: user.user.email,
        name: user.user.name,
        image: user.user.image ?? null,
        kind: "user",
      };
      ctx._tokenId = user.row.id;
      void touchToken(c.env, user.row.id, Date.now()).catch(() => {});
      return next();
    }
    const agent = await findActiveAgent(c.env, raw);
    if (agent) {
      ctx._authedUser = {
        id: agent.id,
        email: agent.email ?? `${agent.id}@agent.local`,
        name: agent.name,
        image: null,
        kind: "agent",
      };
      ctx._agentId = agent.id;
      void touchAgent(c.env, agent.id, Date.now()).catch(() => {});
      return next();
    }
    // Unknown token: still call next() but leave unauthenticated; protected
    // endpoints will 401. This lets /agent/register stay open without a token.
    return next();
  });

  // --- Agent self-registration (public; Auth.md agent_auth) ---
  api.post("/agent/register", async (c) => {
    const ip = c.req.header("cf-connecting-ip") || c.req.header("x-real-ip") || "unknown";
    const rl = rateLimitRegistration(ip);
    if (!rl.allowed) {
      return c.json(
        { error: "rate_limited", message: "Too many registrations from this address", retryAfterSec: rl.retryAfterSec },
        429,
      );
    }
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.name !== "string" || !body.name.trim()) {
      return c.json({ error: "bad_request", message: "name (string) is required" }, 400);
    }
    const { agent, rawKey, prefix } = await registerAgent(c.env, {
      name: String(body.name),
      email: typeof body.email === "string" ? body.email : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
    });
    return c.json(
      {
        agent: { id: agent.id, name: agent.name, email: agent.email, description: agent.description, createdAt: agent.createdAt },
        // Raw key shown once; store it in your secrets manager.
        api_key: rawKey,
        prefix,
        usage: {
          docs: "https://hosthtml.online/docs",
          authmd: "https://hosthtml.online/auth.md",
          scopes: ["pages:read", "pages:write"],
        },
      },
      201,
    );
  });

  api.get("/me", (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    return c.json({ user });
  });

  api.get("/pages", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const limit = Math.min(100, Math.max(1, parseInt(c.req.query("limit") || "30", 10) || 30));
    const offset = Math.max(0, parseInt(c.req.query("offset") || "0", 10) || 0);
    const q = (c.req.query("q") || "").trim().slice(0, 60);
    const db = getDb(c.env);
    const rows = await db
      .select()
      .from(schema.page)
      .where(eq(schema.page.userId, user.id))
      .all();
    const filtered = q
      ? rows.filter(
          (p) =>
            (p.title && p.title.toLowerCase().includes(q.toLowerCase())) ||
            (p.description && p.description.toLowerCase().includes(q.toLowerCase())),
        )
      : rows;
    const sorted = filtered.sort((a, b) => b.updatedAt - a.updatedAt);
    const slice = sorted.slice(offset, offset + limit);
    return c.json({ pages: slice.map(pageRowToJson), total: sorted.length, limit, offset });
  });

  api.get("/pages/:id", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const id = c.req.param("id");
    const db = getDb(c.env);
    const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    if (!row || row.userId !== user.id) return c.json({ error: "not_found" }, 404);
    const obj = await c.env.HTML_BUCKET.get(row.path);
    const content = obj ? await obj.text() : "";
    return c.json({ page: { ...pageRowToJson(row), content } });
  });

  // Minimal per-page stats (PV / UV / last-7-day PV). Calls are logged to
  // stats_demand (agent_stats_fetch for agents, user_api_stats_fetch for human
  // API keys) so we can count how many agents actually want usage data.
  api.get("/pages/:id/stats", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const id = c.req.param("id");
    const db = getDb(c.env);
    const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    if (!row || row.userId !== user.id) return c.json({ error: "not_found" }, 404);
    const uRow = await db.select().from(schema.user).where(eq(schema.user.id, user.id)).get();
    const stats = await getSimplePageStats(c.env, row, uRow?.subdomain ?? null);
    const isAgent = user.kind === "agent";
    c.executionCtx.waitUntil(
      recordDemand(c.env, {
        kind: isAgent ? "agent_stats_fetch" : "user_api_stats_fetch",
        actorId: user.id,
        actorKind: user.kind,
        actorLabel: isAgent ? user.name : user.email,
        pageId: row.id,
        pageTitle: row.title,
        meta: c.req.header("user-agent")?.slice(0, 200) ?? null,
      }),
    );
    return c.json({
      page: {
        id: row.id,
        title: row.title,
        url: row.subdomain ? `https://${row.subdomain}.hosthtml.online` : `/p/${row.id}`,
      },
      stats,
      note: "Minimal stats while we test demand. Counts page views recorded since 2026-12-18 (UTC).",
    });
  });

  api.post("/pages", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.title !== "string" || typeof body.content !== "string") {
      return c.json({ error: "bad_request", message: "title (string) and content (string) are required" }, 400);
    }
    const scan = scanPageContent(body.content);
    if (!scan.ok) {
      console.warn("content_scan_blocked", JSON.stringify({ userId: user.id, signals: scan.signals }));
      return c.json({ error: "content_blocked", code: "phishing_suspected", message: scan.message, signals: scan.signals }, 403);
    }
    const bytes = byteLength(body.content);
    const plan = await getUserPlan(c.env, user.id);
    const quota = await checkQuota(c.env, user.id, { newBytes: bytes, isNewPage: true });
    if (!quota.ok) {
      return c.json({ error: quota.error, code: quota.code, message: quota.message, plan: quota.plan, limit: quota.limit }, quota.status);
    }
    const pro = validateProFields(body, plan);
    if (!pro.ok) return c.json({ error: pro.error, code: pro.code, message: pro.message }, pro.status);

    const id = ulid();
    const now = Date.now();
    const key = `users/${user.id}/${id}.html`;
    const size = await putHtml(c.env, key, body.content);
    const passwordHash = pro.fields.password ? await hashPagePassword(id, pro.fields.password) : null;

    const db = getDb(c.env);
    const sub = await resolveSubdomain(
      db,
      typeof body.subdomain === "string" ? body.subdomain : "",
      String(body.title),
    );
    if (sub.conflict) {
      return c.json(
        { error: "subdomain_taken", message: `Subdomain "${sub.value}" is already in use. Choose a different one.`, subdomain: sub.value },
        409,
      );
    }
    const subdomain = sub.value;
    let coverKey: string | null = null;
    if (typeof body.cover === "string" && body.cover.startsWith("data:image/")) {
      coverKey = await putCover(c.env, id, body.cover);
    }
    const isPublic = typeof body.isPublic === "boolean" ? body.isPublic : false;
    const description =
      typeof body.description === "string" ? body.description.trim().slice(0, 200) || null : null;
    await db.insert(schema.page).values({
      id,
      userId: user.id,
      title: String(body.title),
      slug: slugify(String(body.title)) + "-" + id.slice(-4),
      subdomain,
      path: key,
      cover: coverKey,
      description,
      expiresAt: pro.fields.expiresAt ?? null,
      passwordHash,
      size,
      isPublic,
      createdAt: now,
      updatedAt: now,
    });
    const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    return c.json({ page: pageRowToJson(row!) }, 201);
  });

  api.put("/pages/:id", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const id = c.req.param("id");
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return c.json({ error: "bad_request", message: "JSON body required" }, 400);
    const db = getDb(c.env);
    const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    if (!row || row.userId !== user.id) return c.json({ error: "not_found" }, 404);

    const plan = await getUserPlan(c.env, user.id);
    let size = row.size;
    if (typeof body.content === "string") {
      const scan = scanPageContent(body.content);
      if (!scan.ok) {
        console.warn("content_scan_blocked", JSON.stringify({ userId: user.id, pageId: id, signals: scan.signals }));
        return c.json({ error: "content_blocked", code: "phishing_suspected", message: scan.message, signals: scan.signals }, 403);
      }
      const bytes = byteLength(body.content);
      const quota = await checkQuota(c.env, user.id, { newBytes: bytes, oldBytes: row.size, isNewPage: false });
      if (!quota.ok) {
        return c.json({ error: quota.error, code: quota.code, message: quota.message, plan: quota.plan, limit: quota.limit }, quota.status);
      }
      size = await putHtml(c.env, row.path, body.content);
    }
    const pro = validateProFields(body, plan);
    if (!pro.ok) return c.json({ error: pro.error, code: pro.code, message: pro.message }, pro.status);
    const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : row.title;
    const isPublic = typeof body.isPublic === "boolean" ? body.isPublic : row.isPublic;

    let subdomain = row.subdomain;
    if (typeof body.subdomain === "string" && body.subdomain.trim()) {
      const want = normalizeSubdomain(body.subdomain);
      if (want) {
        const existing = await db.select().from(schema.page).where(eq(schema.page.subdomain, want)).get();
        if (existing && existing.id !== id) {
          return c.json(
            { error: "subdomain_taken", message: `Subdomain "${want}" is already in use. Choose a different one.`, subdomain: want },
            409,
          );
        }
        subdomain = want;
      }
    }
    let description = row.description;
    if (typeof body.description === "string") description = body.description.trim().slice(0, 200) || null;
    let cover: string | null = row.cover;
    if (typeof body.cover === "string") {
      if (body.cover.startsWith("data:image/")) {
        const newKey = await putCover(c.env, id, body.cover);
        if (row.cover && row.cover !== newKey) await deleteCover(c.env, row.cover);
        cover = newKey;
      } else if (body.cover === "") {
        if (row.cover) await deleteCover(c.env, row.cover);
        cover = null;
      }
    }
    const expiresAt = pro.fields.expiresAt !== undefined ? pro.fields.expiresAt : row.expiresAt;
    const passwordHash =
      pro.fields.password === undefined
        ? row.passwordHash
        : pro.fields.password === null
          ? null
          : await hashPagePassword(id, pro.fields.password);
    await db
      .update(schema.page)
      .set({ title, isPublic, size, subdomain, cover, description, expiresAt, passwordHash, updatedAt: Date.now() })
      .where(eq(schema.page.id, id));
    const fresh = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    return c.json({ page: pageRowToJson(fresh!) });
  });

  api.delete("/pages/:id", async (c) => {
    const user = (c as unknown as AuthCtx)._authedUser;
    if (!user) return c.json({ error: "unauthorized" }, 401);
    const id = c.req.param("id");
    const db = getDb(c.env);
    const row = await db.select().from(schema.page).where(eq(schema.page.id, id)).get();
    if (!row || row.userId !== user.id) return c.json({ error: "not_found" }, 404);
    await deleteHtml(c.env, row.path);
    if (row.cover) await deleteCover(c.env, row.cover);
    await db.delete(schema.page).where(eq(schema.page.id, id));
    return c.json({ ok: true });
  });

  return api;
}
