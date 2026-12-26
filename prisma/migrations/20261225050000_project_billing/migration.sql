ALTER TABLE "Project" ADD COLUMN "billingTerms" JSONB;
CREATE TABLE "ProjectInvoice" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "number" SERIAL NOT NULL UNIQUE,
  "projectId" UUID NOT NULL REFERENCES "Project"("id") ON DELETE RESTRICT,
  "description" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL CHECK ("amount" > 0),
  "currency" "CurrencyCode" NOT NULL,
  "issuedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueAt" DATE NOT NULL
);
CREATE INDEX "ProjectInvoice_projectId_issuedAt_idx" ON "ProjectInvoice"("projectId", "issuedAt");
CREATE TABLE "InvoicePayment" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "invoiceId" UUID NOT NULL REFERENCES "ProjectInvoice"("id") ON DELETE RESTRICT,
  "amount" DECIMAL(12,2) NOT NULL CHECK ("amount" > 0),
  "receivedAt" DATE NOT NULL,
  "reference" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "InvoicePayment_invoiceId_idx" ON "InvoicePayment"("invoiceId");
