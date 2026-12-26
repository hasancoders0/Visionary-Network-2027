ALTER TABLE "InvoicePayment" DROP CONSTRAINT "InvoicePayment_amount_check";
ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_amount_check"
  CHECK ("amount" > 0 OR ("amount" < 0 AND "reference" IS NOT NULL AND "reference" = 'Received amount adjustment'));
