-- Phase 3: upstream forwarding channel metadata, request accounting, and gateway logging.
CREATE TYPE "ModelChannelStatus" AS ENUM ('ACTIVE', 'DISABLED');

ALTER TABLE "Provider"
  ADD COLUMN "apiKey" TEXT,
  ADD COLUMN "timeoutMs" INTEGER NOT NULL DEFAULT 30000;

ALTER TABLE "ModelChannel"
  ADD COLUMN "upstreamModelName" TEXT,
  ADD COLUMN "status" "ModelChannelStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "priority" INTEGER NOT NULL DEFAULT 100;

UPDATE "ModelChannel" SET "upstreamModelName" = "providerModelId" WHERE "upstreamModelName" IS NULL;
ALTER TABLE "ModelChannel" ALTER COLUMN "upstreamModelName" SET NOT NULL;

ALTER TABLE "RequestLog"
  ADD COLUMN "modelSlug" TEXT,
  ADD COLUMN "providerId" TEXT,
  ADD COLUMN "channelId" TEXT,
  ADD COLUMN "httpStatus" INTEGER NOT NULL DEFAULT 200,
  ADD COLUMN "totalTokens" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "errorCode" TEXT;

UPDATE "RequestLog" SET "totalTokens" = "inputTokens" + "outputTokens" WHERE "totalTokens" = 0;

DROP INDEX IF EXISTS "ModelChannel_enabled_idx";
ALTER TABLE "ModelChannel" DROP CONSTRAINT IF EXISTS "ModelChannel_modelId_providerId_providerModelId_key";
DROP INDEX IF EXISTS "ModelChannel_modelId_providerId_providerModelId_key";
CREATE UNIQUE INDEX "ModelChannel_modelId_providerId_upstreamModelName_key" ON "ModelChannel"("modelId", "providerId", "upstreamModelName");
CREATE INDEX "Provider_priority_idx" ON "Provider"("priority");
CREATE INDEX "ModelChannel_status_idx" ON "ModelChannel"("status");
CREATE INDEX "ModelChannel_priority_idx" ON "ModelChannel"("priority");
CREATE INDEX "ModelChannel_enabled_idx" ON "ModelChannel"("enabled");
CREATE INDEX "RequestLog_providerId_idx" ON "RequestLog"("providerId");
CREATE INDEX "RequestLog_channelId_idx" ON "RequestLog"("channelId");
