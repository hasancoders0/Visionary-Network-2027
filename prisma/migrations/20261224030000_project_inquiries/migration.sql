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
  "consentAt" TIMESTAMPTZ(6) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'New',
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "ProjectInquiry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectInquiry_status_createdAt_idx" ON "ProjectInquiry"("status", "createdAt");
