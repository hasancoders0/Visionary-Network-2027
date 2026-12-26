import { unstable_cache } from "next/cache";
import { getPrismaClient } from "@/lib/database/prisma";
import { systemDefaults } from "@/lib/system/shared";

export const getSystemSettings = unstable_cache(async () => {
  const row = await getPrismaClient().systemSettings.findUnique({ where: { id: "default" } });
  return row ? { timezone: row.timezone, dateFormat: row.dateFormat, defaultCurrency: row.defaultCurrency, senderName: row.senderName } : systemDefaults;
}, ["system-settings-v1"], { revalidate: 900, tags: ["system-settings"] });

export function smtpConfiguration() {
  const host = process.env.WS_SMTP_HOST?.trim();
  const email = process.env.WS_EMAIL?.trim();
  const port = Number(process.env.WS_SMTP_PORT || 465);
  return { configured: Boolean(host && email && process.env.WS_PASS && Number.isInteger(port) && port > 0 && port <= 65535), email: email || "", host, port };
}
