CREATE TABLE "InquiryRateWindow" (
  "key" TEXT NOT NULL PRIMARY KEY,
  "windowStart" TIMESTAMPTZ(6) NOT NULL,
  "count" INTEGER NOT NULL,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "InquiryRateWindow_updatedAt_idx" ON "InquiryRateWindow"("updatedAt");
