-- Prisma generates these IDs in the application. The outbox raw insert
-- supplies IDs explicitly. Preserve existing UUIDs and foreign keys.
ALTER TABLE public."InquiryMailOutbox" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE public."ProjectInvoice" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE public."InvoicePayment" ALTER COLUMN "id" DROP DEFAULT;

-- Never remove a PostgreSQL built-in or an extension-owned function.
DO $migration$
BEGIN
  IF obj_description(to_regprocedure('public.gen_random_uuid()'), 'pg_proc')
     = 'vnet temporary legacy UUID migration placeholder' THEN
    DROP FUNCTION public.gen_random_uuid();
  END IF;
END;
$migration$;
