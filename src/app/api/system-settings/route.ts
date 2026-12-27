import { transactionalEmail } from "@/lib/email/transactional-template";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createTransport } from "nodemailer";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { getSystemSettings, smtpConfiguration } from "@/lib/system/settings";
import { systemCurrencies, systemDateFormats, systemTimezones } from "@/lib/system/shared";

const schema = z.object({
  timezone: z.string().refine(v => systemTimezones.includes(v)),
  dateFormat: z.string().refine(v => systemDateFormats.includes(v)),
  defaultCurrency: z.string().refine(v => systemCurrencies.includes(v)),
  senderName: z.string().trim().min(1).max(100).refine(v => !/[\r\n]/.test(v))
});
const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("clear-cache") }),
  z.object({ action: z.literal("test-email") })
]);
const headers = { "Cache-Control": "no-store" };
export async function GET() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403, headers });
  const smtp = smtpConfiguration();
  let database = false;
  try { await getPrismaClient().$queryRaw`SELECT 1`; database = true; } catch {}
  const settings = await getSystemSettings();
  return NextResponse.json({ settings, status: { database, smtpConfigured: smtp.configured, senderEmail: smtp.email, environment: process.env.NODE_ENV, version: "0.1.0" } }, { headers });
}
export async function PUT(request: Request) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the settings values." }, { status: 400 });
  await getPrismaClient().systemSettings.upsert({ where: { id: "default" }, create: { id: "default", ...parsed.data }, update: parsed.data });
  revalidateTag("system-settings", { expire: 0 });
  return NextResponse.json({ ok: true });
}
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = action.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  if (parsed.data.action === "clear-cache") {
    revalidateTag("site-settings", { expire: 0 });
    revalidateTag("system-settings", { expire: 0 });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  }
  const smtp = smtpConfiguration();
  if (!smtp.configured) return NextResponse.json({ error: "Workspace SMTP is not configured." }, { status: 503 });
  const settings = await getSystemSettings();
  const transport = createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, requireTLS: smtp.port !== 465, auth: { user: smtp.email, pass: process.env.WS_PASS }, connectionTimeout: 12000, socketTimeout: 20000 });
  try {
    const result = await transport.sendMail({ from: { name: settings.senderName, address: smtp.email }, to: user.email, subject: "Workspace email test", ...transactionalEmail({ category: "System settings", title: "Workspace email test", intro: "Your workspace email configuration is working.", note: "This message was sent from your workspace email settings." }) });
    if (!result.accepted?.length) throw new Error("Not accepted");
    return NextResponse.json({ ok: true, recipient: user.email });
  } catch { return NextResponse.json({ error: "SMTP test failed. Check the server configuration." }, { status: 502 }); }
  finally { transport.close(); }
}

