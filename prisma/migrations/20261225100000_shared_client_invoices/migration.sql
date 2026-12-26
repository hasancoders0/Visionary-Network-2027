ALTER TABLE "ProjectInvoice" ADD COLUMN "sharedClientId" UUID, ADD COLUMN "sharedAt" TIMESTAMPTZ(6);
CREATE INDEX "ProjectInvoice_sharedClientId_idx" ON "ProjectInvoice"("sharedClientId");
ALTER TABLE "ProjectInvoice" ADD CONSTRAINT "ProjectInvoice_sharedClientId_fkey"
  FOREIGN KEY ("sharedClientId") REFERENCES "ClientProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
