import { createHmac } from "node:crypto";
import { getPrismaClient } from "@/lib/database/prisma";

const windowSeconds = 600;

export async function allowInquirySubmission(request: Request) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET is not configured.");
  // Only trust forwarding headers when the deployment proxy overwrites them.
  const address = process.env.TRUST_PROXY_HEADERS === "true"
    ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    : undefined;
  const bucket = address ? `ip:${address}` : "shared";
  const key = createHmac("sha256", secret).update(bucket).digest("hex");
  const limit = address ? 5 : 60;
  const rows = await getPrismaClient().$queryRaw<Array<{ count: number }>>`
    INSERT INTO "InquiryRateWindow" ("key", "windowStart", "count", "updatedAt")
    VALUES (${key}, now(), 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "InquiryRateWindow"."windowStart" <= now() - make_interval(secs => ${windowSeconds})
        THEN 1 ELSE "InquiryRateWindow"."count" + 1 END,
      "windowStart" = CASE WHEN "InquiryRateWindow"."windowStart" <= now() - make_interval(secs => ${windowSeconds})
        THEN now() ELSE "InquiryRateWindow"."windowStart" END,
      "updatedAt" = now()
    RETURNING "count"
  `;
  return rows[0].count <= limit;
}
