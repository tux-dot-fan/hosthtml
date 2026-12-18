-- Free/Pro plans + Pro link controls.
-- plan: 'free' (default) | 'pro'
-- expiresAt: epoch ms when the public link stops working (NULL = never)
-- passwordHash: sha256 hex of the page access password (NULL = no password)
ALTER TABLE "user" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'free';
ALTER TABLE "page" ADD COLUMN "expiresAt" INTEGER;
ALTER TABLE "page" ADD COLUMN "passwordHash" TEXT;

-- GRANDFATHER: users already above the free limits (more than 10 pages or
-- more than 20 MB total) keep their usage by starting on Pro for now.
UPDATE "user" SET "plan" = 'pro'
WHERE "id" IN (
  SELECT "userId" FROM "page"
  GROUP BY "userId"
  HAVING count(*) > 10 OR coalesce(sum("size"), 0) > 20971520
);
