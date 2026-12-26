CREATE TABLE "SystemSettings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka',
  "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  "defaultCurrency" TEXT NOT NULL DEFAULT 'USD',
  "senderName" TEXT NOT NULL DEFAULT 'Visionary Network Workspace',
  "senderEmail" TEXT,
  "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SystemSettings_pkey" PRIMARY KEY ("id")
);
