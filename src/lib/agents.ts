/**
 * Agent self-registration for Auth.md / OAuth Protected Resource Metadata.
 *
 * Agents register anonymously via POST /api/v1/agent/register (see /auth.md).
 * Each agent receives its own API key used as `Authorization: Bearer <key>`
 * against /api/v1/*. Only the SHA-256 hash is persisted.
 *
 * Because the service has no outbound email provider yet, we support the
 * "anonymous" identity type from Auth.md (identity_types_supported includes
 * "anonymous") rather than verified_email. Rate limiting throttles registrations
 * per IP to prevent abuse.
 */
import { eq, isNull } from "drizzle-orm";
import { ulid } from "ulid";
import { getDb } from "../db";
import * as schema from "../db/schema";
import { mintToken, sha256Hex } from "./api-keys";

export interface AgentRow {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  description: string | null;
  tokenPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
  revokedAt: number | null;
}

const NAME_MAX = 80;
const DESC_MAX = 400;
const EMAIL_MAX = 200;

/** Sanitize an agent name / description to plain short text. */
function clean(s: unknown, max: number): string {
  return typeof s === "string" ? s.trim().slice(0, max) : "";
}

/**
 * Register a new agent and mint its API key.
 *
 * Creates a backing "user" row (same id) so that pages the agent creates
 * satisfy page.userId's foreign key to "user"(id). Returns the raw key (shown
 * once) alongside the persisted prefix.
 */
export async function registerAgent(
  env: { DB: D1Database },
  opts: { name: string; email?: string; description?: string },
): Promise<{ agent: AgentRow; rawKey: string; prefix: string }> {
  const name = clean(opts.name, NAME_MAX) || "agent";
  const email = clean(opts.email, EMAIL_MAX) || null;
  const description = clean(opts.description, DESC_MAX) || null;

  const { raw, prefix, hash } = await mintToken();
  const now = Date.now();
  const id = ulid();

  const db = getDb(env as never);
  // Backing user row (agent.id == user.id). email must be unique; use the
  // agent-declared email if provided, else a generated placeholder.
  const userEmail = email ?? `${id}@agent.hosthtml.online`;
  const userValues: typeof schema.user.$inferInsert = {
    id,
    name,
    email: userEmail,
    emailVerified: false,
    createdAt: new Date(now),
    updatedAt: new Date(now),
  };
  await db.insert(schema.user).values(userValues);
  await db.insert(schema.agent).values({
    id,
    userId: id,
    name,
    email,
    description,
    tokenPrefix: prefix,
    tokenHash: hash,
    lastUsedAt: null,
    createdAt: now,
    revokedAt: null,
  });

  return {
    agent: { id, userId: id, name, email, description, tokenPrefix: prefix, lastUsedAt: null, createdAt: now, revokedAt: null },
    rawKey: raw,
    prefix,
  };
}

/** Look up an active (non-revoked) agent by its raw API key. */
export async function findActiveAgent(env: { DB: D1Database }, raw: string): Promise<AgentRow | null> {
  const hash = await sha256Hex(raw);
  const db = getDb(env as never);
  const row = await db.select().from(schema.agent).where(eq(schema.agent.tokenHash, hash)).get();
  if (!row || row.revokedAt) return null;
  return row;
}

/** Update an agent's lastUsedAt (fire-and-forget). */
export async function touchAgent(env: { DB: D1Database }, id: string, at: number): Promise<void> {
  const db = getDb(env as never);
  await db.update(schema.agent).set({ lastUsedAt: at }).where(eq(schema.agent.id, id));
}

/**
 * Simple in-memory rate limiter for registration, keyed by caller IP.
 * Counts successful registrations per window; over the limit returns how long
 * to wait (seconds). Cloudflare Durable Objects would be stronger, but a single
 * Worker isolate keeping a short window is adequate for now.
 */
const regWindows = new Map<string, { count: number; windowStart: number }>();
const REG_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const REG_MAX_PER_WINDOW = 5; // 5 registrations per IP per hour

export function rateLimitRegistration(clientIp: string): { allowed: boolean; retryAfterSec?: number } {
  const key = clientIp || "unknown";
  const now = Date.now();
  const entry = regWindows.get(key);
  if (!entry || now - entry.windowStart >= REG_WINDOW_MS) {
    regWindows.set(key, { count: 1, windowStart: now });
    return { allowed: true };
  }
  if (entry.count >= REG_MAX_PER_WINDOW) {
    const retryAfterSec = Math.max(1, Math.ceil((REG_WINDOW_MS - (now - entry.windowStart)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  entry.count += 1;
  return { allowed: true };
}
