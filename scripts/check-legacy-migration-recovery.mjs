import { existsSync } from "node:fs";
import pg from "pg";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  const { rows: [state] } = await client.query(`
    SELECT current_database() AS database,
      to_regclass('public."InquiryMailOutbox"') IS NOT NULL AS outbox_exists,
      to_regclass('public."ProjectInvoice"') IS NOT NULL AS invoice_exists,
      to_regclass('public."InvoicePayment"') IS NOT NULL AS payment_exists,
      EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
        AND table_name='Project' AND column_name='billingTerms') AS billing_exists
  `);
  const { rows: failed } = await client.query(`
    SELECT migration_name, logs FROM "_prisma_migrations"
    WHERE finished_at IS NULL AND rolled_back_at IS NULL
  `);
  console.log("Database:", state.database);
  console.log("Failed migrations:", failed.map(r => r.migration_name).join(", ") || "none");
  console.log("Existing objects:", {
    outbox: state.outbox_exists, invoice: state.invoice_exists,
    payment: state.payment_exists, billingTerms: state.billing_exists,
  });
  const recoverable = failed.length === 1 &&
    failed[0].migration_name === "20261225040000_inquiry_mail_outbox" &&
    String(failed[0].logs).includes("gen_random_uuid") &&
    !state.outbox_exists && !state.invoice_exists && !state.payment_exists && !state.billing_exists;
  if (recoverable) {
    console.log("The known failed migration has no outbox table. After backup and uploading the compatibility migrations, review the recovery instructions in docs/postgres-10-recovery.md.");
  } else if (failed.length) {
    console.error("Unexpected migration state. Do not resolve automatically.");
    process.exitCode = 1;
  }
} catch (error) {
  console.error("Read-only recovery check failed:", error.code || "unknown");
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
