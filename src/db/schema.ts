import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

// Better Auth tables. These must match the migration (0001_init.sql) so the
// drizzle adapter can map user/session/account/verification models.

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  subdomain: text("subdomain"), // user-level subdomain: <subdomain>.hosthtml.online
  plan: text("plan").notNull().default("free"), // 'free' | 'pro' (set manually by admin for now)
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull(),
  token: text("token").notNull().unique(),
  expiresAt: integer("expiresAt", { mode: "timestamp_ms" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).notNull(),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  userId: text("userId").notNull(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp_ms" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp_ms" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }),
});

export const page = sqliteTable(
  "page",
  {
    id: text("id").primaryKey(),              // ULID
    userId: text("userId").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),             // human/URL-friendly name
    subdomain: text("subdomain"),             // sub-domain prefix: <subdomain>.hosthtml.online
    path: text("path").notNull(),             // R2 key: "users/<userId>/<pageId>.html"
    cover: text("cover"),                     // R2 key for cover image: "covers/<pageId>.<ext>"
    description: text("description"),         // short page description / excerpt
    expiresAt: integer("expiresAt"),          // Pro: link stops serving after this ms (NULL = never)
    passwordHash: text("passwordHash"),       // Pro: sha256 hex of the access password (NULL = open)
    size: integer("size").notNull().default(0),
    isPublic: integer("isPublic", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("createdAt").notNull(),
    updatedAt: integer("updatedAt").notNull(),
  },
  (t) => [index("idx_page_user").on(t.userId), index("idx_page_public").on(t.isPublic), index("idx_page_subdomain").on(t.subdomain)],
);

// API tokens (Bearer auth) for /api/v1/*. Raw value is returned to the user once
// on creation; the column we keep is only the SHA-256 hex of the raw token.
export const apiToken = sqliteTable(
  "api_token",
  {
    id: text("id").primaryKey(),              // ULID
    userId: text("userId").notNull(),
    name: text("name").notNull(),
    prefix: text("prefix").notNull(),         // ~12-char prefix of the raw token, for UI display
    hash: text("hash").notNull(),             // hex SHA-256 of the full raw token, for lookup
    lastUsedAt: integer("lastUsedAt"),
    createdAt: integer("createdAt").notNull(),
    revokedAt: integer("revokedAt"),          // NULL = active
  },
  (t) => [index("idx_api_token_user").on(t.userId), index("idx_api_token_hash").on(t.hash)],
);

// Agents: anonymous self-registration for AI/automation access to /api/v1/*.
// An agent backs onto a "user" row (same id) so page.userId's foreign key
// to "user"(id) holds. The agent table stores only the token credential
// (SHA-256 hash) and metadata. See migrations/0006_add_agent.sql and /auth.md.
export const agent = sqliteTable(
  "agent",
  {
    id: text("id").primaryKey(),              // ULID; == the backing user.id
    userId: text("userId").notNull(),         // the backing "user" row id (== id)
    name: text("name").notNull(),             // display name of the agent / integration
    email: text("email"),                     // optional, agent-declared email (NOT verified)
    description: text("description"),         // optional free-text purpose
    tokenPrefix: text("tokenPrefix").notNull(),
    tokenHash: text("tokenHash").notNull(),   // hex SHA-256 of the full raw token
    lastUsedAt: integer("lastUsedAt"),
    createdAt: integer("createdAt").notNull(),
    revokedAt: integer("revokedAt"),          // NULL = active
  },
  (t) => [index("idx_agent_token_hash").on(t.tokenHash)],
);

// Pageview log for daily visit stats (PV/UV). See migrations/0007_add_pageview.sql.
// Rows older than RETENTION_DAYS (src/lib/stats.ts) are pruned periodically.
export const pageview = sqliteTable(
  "pageview",
  {
    ts: integer("ts").notNull(),          // epoch ms of the request
    date: text("date").notNull(),         // UTC date (YYYY-MM-DD)
    visitor: text("visitor").notNull(),   // salted SHA-256 hex (truncated) of client IP
    host: text("host").notNull(),         // request host
    path: text("path").notNull(),         // request pathname
    refHost: text("refHost"),             // referring hostname only (NULL = direct/internal or pre-0008)
    source: text("source"),               // direct|internal|search|social|ai|referral (NULL = pre-0008)
    country: text("country"),             // ISO 3166-1 alpha-2 country code from cf-ipcountry (NULL = unknown/pre-0009)
  },
  (t) => [index("idx_pageview_date").on(t.date), index("idx_pageview_date_visitor").on(t.date, t.visitor)],
);

// Demand probe for the analytics feature: clicks / API calls counted in admin.
// See migrations/0010_stats_demand.sql.
export const statsDemand = sqliteTable(
  "stats_demand",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ts: integer("ts").notNull(),
    date: text("date").notNull(),
    kind: text("kind").notNull(), // user_stats_click | user_api_stats_fetch | agent_stats_fetch
    actorId: text("actorId"),
    actorKind: text("actorKind"),
    actorLabel: text("actorLabel"),
    pageId: text("pageId"),
    pageTitle: text("pageTitle"),
    meta: text("meta"),
  },
  (t) => [index("idx_stats_demand_kind_date").on(t.kind, t.date), index("idx_stats_demand_ts").on(t.ts)],
);
