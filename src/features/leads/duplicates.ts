import { Prisma } from "@/generated/prisma/client";

function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (/^00880\d{10}$/.test(digits)) return "0" + digits.slice(5);
  if (/^880\d{10}$/.test(digits)) return "0" + digits.slice(3);
  return digits;
}

export async function hasContactDuplicate(tx: Prisma.TransactionClient, email: string, phone: string, excludeLead?: string) {
  const normalizedEmail = email.trim().toLowerCase(), normalizedPhone = phoneDigits(phone);
  const keys = [normalizedEmail && "email:" + normalizedEmail, normalizedPhone && "phone:" + normalizedPhone].filter(Boolean).sort() as string[];
  for (const key of keys) await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${key}))`;
  const rows = await tx.$queryRaw<Array<{ found: number }>>`
    WITH contacts AS (
      SELECT "id", "email", "phone", true AS lead FROM "Lead"
      WHERE "convertedClientId" IS NULL
      UNION ALL SELECT "id", "email", "phone", false AS lead FROM "ClientProfile"
    ), normalized AS (
      SELECT *, regexp_replace(coalesce("phone", ''), '[^0-9]', '', 'g') AS digits FROM contacts
    )
    SELECT 1 AS found FROM normalized
    WHERE (NOT lead OR ${excludeLead ?? null}::uuid IS NULL OR "id" <> ${excludeLead ?? null}::uuid)
      AND ((${normalizedEmail} <> '' AND lower(trim(coalesce("email", ''))) = ${normalizedEmail})
       OR (${normalizedPhone} <> '' AND
        CASE WHEN digits ~ '^00880[0-9]{10}$' THEN '0' || substring(digits from 6)
             WHEN digits ~ '^880[0-9]{10}$' THEN '0' || substring(digits from 4)
             ELSE digits END = ${normalizedPhone}))
    LIMIT 1`;
  return rows.length > 0;
}
