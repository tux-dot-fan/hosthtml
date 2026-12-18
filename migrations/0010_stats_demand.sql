-- Demand probe for paid analytics: records when a user clicks the per-page
-- "Stats" button, and when an API client / agent calls the page-stats endpoint.
-- Ignored by the analytics UI; just counted in the admin overview.
CREATE TABLE IF NOT EXISTS "stats_demand" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "ts" INTEGER NOT NULL,
  "date" TEXT NOT NULL,
  "kind" TEXT NOT NULL,          -- user_stats_click | user_api_stats_fetch | agent_stats_fetch
  "actorId" TEXT,
  "actorKind" TEXT,              -- user | agent
  "actorLabel" TEXT,             -- email / agent name snapshot
  "pageId" TEXT,
  "pageTitle" TEXT,
  "meta" TEXT
);
CREATE INDEX IF NOT EXISTS "idx_stats_demand_kind_date" ON "stats_demand" ("kind", "date");
CREATE INDEX IF NOT EXISTS "idx_stats_demand_ts" ON "stats_demand" ("ts");
