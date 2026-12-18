-- API tokens (Bearer auth) for programmatic access to /api/v1/*.
-- The raw token is shown to the user exactly once, then we only store SHA-256.
CREATE TABLE IF NOT EXISTS "api_token" (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,                 -- first ~12 chars of the raw token, for UI display only
  hash TEXT NOT NULL,                   -- SHA-256 hex of the full raw token, for lookup
  lastUsedAt INTEGER,
  createdAt INTEGER NOT NULL,
  revokedAt INTEGER,                    -- NULL = active
  FOREIGN KEY (userId) REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_api_token_user ON api_token(userId);
CREATE INDEX IF NOT EXISTS idx_api_token_hash ON api_token(hash);
