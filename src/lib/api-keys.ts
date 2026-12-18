/**
 * API key generation, hashing, and lookup for Bearer-token authentication
 * against /api/v1/*. Workers expose Web Crypto via globalThis.crypto.subtle.
 */
import { eq, and, isNull } from "drizzle-orm";
import { getDb } from "../db";
import * as schema from "../db/schema";

/** Token format: `hh_live_<32 url-safe random chars>`. Total 39 chars. */
const TOKEN_PREFIX = "hh_live_";

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Build a fresh raw token together with the prefix/hash we persist. */
export async function mintToken(): Promise<{
  raw: string;
  prefix: string;
  hash: string;
}> {
  const bytes = new Uint8Array(24); // 24 bytes -> 32 base64url chars
  crypto.getRandomValues(bytes);
  const body = toBase64Url(bytes);
  const raw = TOKEN_PREFIX + body;
  const hash = await sha256Hex(raw);
  // ~12 visible chars (prefix + 4 of body) so users can recognise the token.
  const prefix = raw.slice(0, 12);
  return { raw, prefix, hash };
}

/** Hex-encoded SHA-256 digest of the input string. */
export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  const bytes = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

export interface ApiTokenRow {
  id: string;
  userId: string;
  name: string;
  prefix: string;
  lastUsedAt: number | null;
  createdAt: number;
  revokedAt: number | null;
}

/** Look up an active (non-revoked) token by its raw value. Returns null if no
 *  match, the token is revoked, or the user no longer exists. */
export async function findActiveToken(env: { DB: D1Database }, raw: string): Promise<{
  row: ApiTokenRow & { hash: string };
  user: { id: string; email: string; name: string; image: string | null };
} | null> {
  const hash = await sha256Hex(raw);
  const db = getDb(env as never);
  const tokenRow = await db
    .select()
    .from(schema.apiToken)
    .where(and(eq(schema.apiToken.hash, hash), isNull(schema.apiToken.revokedAt)))
    .get();
  if (!tokenRow) return null;
  const userRow = await db.select().from(schema.user).where(eq(schema.user.id, tokenRow.userId)).get();
  if (!userRow) return null;
  return { row: tokenRow, user: userRow };
}

/** Update lastUsedAt (fire-and-forget). */
export async function touchToken(env: { DB: D1Database }, id: string, at: number): Promise<void> {
  const db = getDb(env as never);
  await db.update(schema.apiToken).set({ lastUsedAt: at }).where(eq(schema.apiToken.id, id));
}
