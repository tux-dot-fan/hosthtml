/**
 * Session-authenticated routes for users to manage their API tokens.
 * Mounted at /api/keys (and /api/keys/:id).
 *
 * The raw token is returned ONLY in the response to the create call — it is
 * never stored, never logged, and never returned again. Subsequent listings
 * show only the prefix + metadata.
 */
import { Hono } from "hono";
import { eq, and, isNull } from "drizzle-orm";
import { ulid } from "ulid";
import { getDb } from "../db";
import * as schema from "../db/schema";
import { requireAuth, type UserVar } from "../lib/auth-mw";
import { mintToken } from "../lib/api-keys";
import type { Auth } from "../auth";
import type { Env } from "../env";

type KeysApp = {
  Variables: { user: UserVar };
  Bindings: Env;
};

export function createKeysRouter(getAuth: (env: Env) => Auth) {
  const api = new Hono<KeysApp>();
  api.use("/keys/*", requireAuth((c) => getAuth(c.env)));

  // List tokens for the current user. Revoked tokens are not returned.
  api.get("/keys", async (c) => {
    const user = c.get("user");
    const db = getDb(c.env);
    const rows = await db
      .select()
      .from(schema.apiToken)
      .where(and(eq(schema.apiToken.userId, user.id), isNull(schema.apiToken.revokedAt)))
      .all();
    return c.json({
      tokens: rows.map((t) => ({
        id: t.id,
        name: t.name,
        prefix: t.prefix,
        lastUsedAt: t.lastUsedAt,
        createdAt: t.createdAt,
      })),
    });
  });

  // Create a new token. The raw value is returned in this response only.
  api.post("/keys", async (c) => {
    const user = c.get("user");
    const body = await c.req.json().catch(() => ({} as Record<string, unknown>));
    const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 60) : "Untitled token";
    const now = Date.now();
    const { raw, prefix, hash } = await mintToken();
    const id = ulid();
    const db = getDb(c.env);
    await db.insert(schema.apiToken).values({
      id,
      userId: user.id,
      name,
      prefix,
      hash,
      lastUsedAt: null,
      createdAt: now,
      revokedAt: null,
    });
    return c.json(
      {
        token: {
          id,
          name,
          prefix,
          createdAt: now,
          // Raw secret shown exactly once:
          key: raw,
        },
      },
      201,
    );
  });

  // Revoke a token (soft delete; the row stays so audit/history is possible).
  api.delete("/keys/:id", async (c) => {
    const user = c.get("user");
    const id = c.req.param("id");
    const db = getDb(c.env);
    const row = await db.select().from(schema.apiToken).where(eq(schema.apiToken.id, id)).get();
    if (!row) return c.json({ error: "not found" }, 404);
    if (row.userId !== user.id) return c.json({ error: "forbidden" }, 403);
    if (row.revokedAt) return c.json({ ok: true }); // idempotent
    await db
      .update(schema.apiToken)
      .set({ revokedAt: Date.now() })
      .where(eq(schema.apiToken.id, id));
    return c.json({ ok: true });
  });

  return api;
}
