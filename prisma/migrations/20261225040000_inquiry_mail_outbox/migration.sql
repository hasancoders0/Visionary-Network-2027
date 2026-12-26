CREATE TABLE "InquiryMailOutbox" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "inquiryId" UUID NOT NULL REFERENCES "ProjectInquiry"("id") ON DELETE CASCADE,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('ADMIN', 'CONFIRMATION')),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "availableAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "claimedAt" TIMESTAMPTZ,
  "sentAt" TIMESTAMPTZ,
  "failed" BOOLEAN NOT NULL DEFAULT false,
  UNIQUE ("inquiryId", "kind")
);
CREATE INDEX "InquiryMailOutbox_pending" ON "InquiryMailOutbox" ("availableAt") WHERE "sentAt" IS NULL AND NOT "failed";
