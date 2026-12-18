-- Visitor country from Cloudflare's cf-ipcountry header (ISO 3166-1 alpha-2).
-- NULL for rows recorded before this migration or when the edge cannot tell.
ALTER TABLE "pageview" ADD COLUMN "country" TEXT;
