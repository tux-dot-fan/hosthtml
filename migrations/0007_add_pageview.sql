-- Pageview tracking for daily visit stats (PV / UV).
-- One row per HTML page render (GET, 2xx, text/html, non-bot).
-- `visitor` is a salted SHA-256 of the client IP (no raw IPs stored).
-- Raw rows are pruned periodically; see src/lib/stats.ts (RETENTION_DAYS).
CREATE TABLE IF NOT EXISTS "pageview" (
  ts INTEGER NOT NULL,        -- epoch ms of the request
  date TEXT NOT NULL,         -- UTC date (YYYY-MM-DD)
  visitor TEXT NOT NULL,      -- salted SHA-256 hex (truncated) of client IP
  host TEXT NOT NULL,         -- request host (hosthtml.online or <sub>.hosthtml.online)
  path TEXT NOT NULL          -- request pathname
);
CREATE INDEX IF NOT EXISTS idx_pageview_date ON pageview(date);
CREATE INDEX IF NOT EXISTS idx_pageview_date_visitor ON pageview(date, visitor);
