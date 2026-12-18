-- Agents: anonymous self-registration for AI/automation access to /api/v1/*.
-- Auth.md / OAuth Protected Resource Metadata exposes this via agent_auth.
--
-- An agent backs onto a "user" row (agent.userId == agent.id) because the
-- "page" table has `FOREIGN KEY (userId) REFERENCES "user"(id)`, so pages the
-- agent creates must reference a real user. The agent table stores only the
-- token credential (SHA-256 hash) and metadata.
--
-- NOTE: this migration drops and recreates the table so it stays idempotent
-- for a fresh apply; it is safe because agents are short-lived.
DROP TABLE IF EXISTS "agent";
CREATE TABLE IF NOT EXISTS "agent" (
  id TEXT PRIMARY KEY,          -- ULID; == the backing user.id
  userId TEXT NOT NULL,         -- backing "user" row id (== id)
  name TEXT NOT NULL,           -- display name of the agent / integration
  email TEXT,                   -- optional, agent-declared email (NOT verified)
  description TEXT,             -- optional free-text purpose
  tokenPrefix TEXT NOT NULL,    -- first ~12 chars of the raw token, for display/lookup
  tokenHash TEXT NOT NULL,      -- SHA-256 hex of the full raw token, for lookup
  lastUsedAt INTEGER,
  createdAt INTEGER NOT NULL,
  revokedAt INTEGER             -- NULL = active
);
CREATE INDEX IF NOT EXISTS idx_agent_token_hash ON agent(tokenHash);
