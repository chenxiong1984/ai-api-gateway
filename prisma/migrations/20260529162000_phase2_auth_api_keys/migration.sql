-- Phase 2: auth/API key/database foundations.
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'USER';

CREATE INDEX "User_groupId_idx" ON "User"("groupId");
CREATE INDEX "User_status_idx" ON "User"("status");
CREATE INDEX "ApiKey_userId_idx" ON "ApiKey"("userId");
CREATE INDEX "ApiKey_status_idx" ON "ApiKey"("status");
CREATE INDEX "Provider_status_idx" ON "Provider"("status");
CREATE INDEX "AiModel_status_idx" ON "AiModel"("status");
CREATE INDEX "ModelChannel_modelId_idx" ON "ModelChannel"("modelId");
CREATE INDEX "ModelChannel_providerId_idx" ON "ModelChannel"("providerId");
CREATE INDEX "ModelChannel_enabled_idx" ON "ModelChannel"("enabled");
CREATE INDEX "RequestLog_userId_createdAt_idx" ON "RequestLog"("userId", "createdAt");
CREATE INDEX "RequestLog_apiKeyId_createdAt_idx" ON "RequestLog"("apiKeyId", "createdAt");
CREATE INDEX "RequestLog_modelId_createdAt_idx" ON "RequestLog"("modelId", "createdAt");
CREATE INDEX "RequestLog_status_idx" ON "RequestLog"("status");
CREATE INDEX "BalanceTransaction_userId_createdAt_idx" ON "BalanceTransaction"("userId", "createdAt");
CREATE INDEX "BalanceTransaction_type_idx" ON "BalanceTransaction"("type");
CREATE INDEX "Payment_userId_createdAt_idx" ON "Payment"("userId", "createdAt");
CREATE INDEX "Payment_status_idx" ON "Payment"("status");
CREATE INDEX "AdminOperationLog_adminUserId_createdAt_idx" ON "AdminOperationLog"("adminUserId", "createdAt");
CREATE INDEX "AdminOperationLog_action_idx" ON "AdminOperationLog"("action");
