-- Phase 4: admin-managed providers, models, and channels.
ALTER TYPE "UserRole" ADD VALUE 'SUPER_ADMIN';
ALTER TABLE "Provider" ADD COLUMN "maxRetries" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AiModel"
  ADD COLUMN "displayName" TEXT,
  ADD COLUMN "providerName" TEXT,
  ADD COLUMN "cachedInputPricePer1M" DECIMAL(12, 6),
  ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 100;
UPDATE "AiModel" SET "displayName" = "name", "providerName" = 'Gateway' WHERE "displayName" IS NULL OR "providerName" IS NULL;
ALTER TABLE "AiModel" ALTER COLUMN "displayName" SET NOT NULL;
ALTER TABLE "AiModel" ALTER COLUMN "providerName" SET NOT NULL;
CREATE INDEX "AiModel_sortOrder_idx" ON "AiModel"("sortOrder");
