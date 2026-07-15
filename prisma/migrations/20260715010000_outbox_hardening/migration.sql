CREATE TYPE "OutboxStatus" AS ENUM ('PENDING','PROCESSING','PROCESSED','FAILED');
CREATE TABLE "OutboxEvent" (
  "id" TEXT PRIMARY KEY,
  "aggregateType" TEXT NOT NULL,
  "aggregateId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OutboxEvent_aggregateType_aggregateId_eventType_key" UNIQUE ("aggregateType", "aggregateId", "eventType")
);
CREATE INDEX "OutboxEvent_status_availableAt_idx" ON "OutboxEvent"("status", "availableAt");
CREATE INDEX "OutboxEvent_createdAt_idx" ON "OutboxEvent"("createdAt");
CREATE UNIQUE INDEX "SddExecution_issueKey_specificationVersion_key" ON "SddExecution"("issueKey", "specificationVersion");
