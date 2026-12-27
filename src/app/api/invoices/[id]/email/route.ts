import { transactionalEmail } from "@/lib/email/transactional-template";
import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createTransport } from "nodemailer";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getInvoicePdfData } from "@/features/billing/invoice-data";
import { renderInvoicePdf } from "@/features/billing/invoice-pdf";

export const runtime = "nodejs";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = z.object({ to: z.email() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid recipient email." }, { status: 400 });
  const data = await getInvoicePdfData((await params).id);
  if (!data) return NextResponse.json({ error: "Invoice unavailable." }, { status: 404 });
  const host = process.env.WS_SMTP_HOST?.trim(), from = process.env.WS_EMAIL?.trim(), pass = process.env.WS_PASS;
  const port = Number(process.env.WS_SMTP_PORT || 465);
  if (!host || !from || !pass || !Number.isInteger(port)) return NextResponse.json({ error: "Workspace email is not configured." }, { status: 503 });
  const transport = createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user: from, pass }, connectionTimeout: 12000, socketTimeout: 30000 });
  try {
    const settings = await getSystemSettings().catch(() => systemDefaults);
    const pdf = await renderInvoicePdf(data);
    const number = String(data.number).padStart(4, "0");
    const message = transactionalEmail({ category: "Billing", title: "Invoice INV-" + number, intro: "Hello, your invoice is attached as a PDF.", details: [{ label: "Project", value: data.projectName }], note: "If you have any questions about this invoice, please reply to this email." });
    await transport.sendMail({ from: { name: settings.senderName, address: from }, to: parsed.data.to,
      subject: `Visionary Network invoice INV-${number}`,
      ...message,
      attachments: [...message.attachments, { filename: `INV-${number}.pdf`, content: pdf, contentType: "application/pdf" }] });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[invoice email]", error);
    return NextResponse.json({ error: "Could not send the invoice email." }, { status: 503 });
  } finally { transport.close(); }
}
