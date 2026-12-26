ALTER TABLE "Opportunity" ADD COLUMN "reopenAt" TIMESTAMPTZ(6), ADD COLUMN "reopenDates" JSONB, ADD COLUMN "reopenNote" TEXT;
ALTER TABLE "Project" ADD COLUMN "reviewFeedback" TEXT, ADD COLUMN "revisionRequestedAt" TIMESTAMPTZ(6);
CREATE INDEX "Opportunity_reopenAt_idx" ON "Opportunity"("reopenAt");

-- Remove pending sales reminders for opportunities already closed.
-- Completed/cancelled history and project-linked reminders are retained.
DELETE FROM "FollowUp" AS f
USING "Opportunity" AS o
WHERE f."opportunityId" = o."id"
  AND f."projectId" IS NULL
  AND f."status" = 'SCHEDULED'
  AND o."stage" IN ('CLOSED_WON', 'CLOSED_LOST');
