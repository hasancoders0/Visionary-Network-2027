import { NextResponse } from "next/server";
import { createTransport } from "nodemailer";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { workspaceSmtpReady } from "@/lib/email/follow-up-mail";

export async function POST() {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const due = await getPrismaClient().followUp.count({ where: { status: "SCHEDULED", deliveryEligible: true, dueAt: { lte: new Date() } } });
  if (!workspaceSmtpReady()) return NextResponse.json({ smtp: "Not configured", due, cron: Boolean(process.env.CRON_FOLLOW_UP_SECRET && process.env.CRON_FOLLOW_UP_SECRET.length >= 32) });
  const port = Number(process.env.WS_SMTP_PORT || 465);
  const transport = createTransport({ host: process.env.WS_SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465, auth: { user: process.env.WS_EMAIL, pass: process.env.WS_PASS }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 15000 });
  let smtp = "Connection failed";
  try { await transport.verify(); smtp = "Connection verified"; } catch { /* Do not expose SMTP credentials. */ } finally { transport.close(); }
  return NextResponse.json({ smtp, due, cron: Boolean(process.env.CRON_FOLLOW_UP_SECRET && process.env.CRON_FOLLOW_UP_SECRET.length >= 32) });
}
