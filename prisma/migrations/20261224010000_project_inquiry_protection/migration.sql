CREATE TABLE "ProjectInquiry" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "company" TEXT NOT NULL DEFAULT '',
  "kind" TEXT NOT NULL,
  "itemName" TEXT NOT NULL,
  "slug" TEXT NOT NULL DEFAULT '',
  "timeline" TEXT NOT NULL DEFAULT '',
  "budget" TEXT NOT NULL DEFAULT '',
  "brief" TEXT NOT NULL,
  "contactMethod" TEXT NOT NULL,
  "whatsappNumber" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'New',
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "ProjectInquiry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectInquiry_createdAt_idx" ON "ProjectInquiry"("createdAt");
CREATE TABLE "InquiryRateLimit" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "expiresAt" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "InquiryRateLimit_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "InquiryRateLimit_expiresAt_idx" ON "InquiryRateLimit"("expiresAt");
