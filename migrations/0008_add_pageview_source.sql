-- Referrer + source classification for traffic analytics.
-- source: direct | internal | search | social | ai | referral | unknown (NULL = older rows)
-- refHost: the referring hostname only (never the full URL / query string).
ALTER TABLE "pageview" ADD COLUMN "refHost" TEXT;
ALTER TABLE "pageview" ADD COLUMN "source" TEXT;
CREATE INDEX IF NOT EXISTS "idx_pageview_date_host_path" ON "pageview" ("date", "host", "path");
