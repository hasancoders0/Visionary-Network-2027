import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { createTransport } from "nodemailer";

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function workspaceSmtpReady() {
  return Boolean(process.env.WS_SMTP_HOST?.trim() && process.env.WS_EMAIL?.trim() && process.env.WS_PASS && Number.isInteger(Number(process.env.WS_SMTP_PORT || 465)));
}

export async function sendFollowUpMail(to: string, name: string, title: string, dueAt: Date) {
  if (!workspaceSmtpReady()) throw new Error("Workspace SMTP is not configured.");
  const port = Number(process.env.WS_SMTP_PORT || 465);
  const from = process.env.WS_EMAIL!.trim();
  const settings = await getSystemSettings().catch(() => systemDefaults);
  const brand = settings.senderName;
  const due = new Intl.DateTimeFormat("en-GB", { timeZone: settings.timezone, dateStyle: "full", timeStyle: "short" }).format(dueAt);
  const transport = createTransport({ host: process.env.WS_SMTP_HOST!.trim(), port, secure: port === 465, requireTLS: port !== 465, auth: { user: from, pass: process.env.WS_PASS }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 30000 });
  try {
    const result = await transport.sendMail({
      from: { name: brand, address: from }, to,
      subject: "Follow-up reminder: " + title.replace(/[\r\n]/g, " "),
      text: "Hello " + name + ",\n\nYour follow-up is due.\n" + title + "\n" + due + " (" + settings.timezone + ")\n\n" + brand,
      html: `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#172033"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#fff;border:1px solid #dbe3ef;border-radius:12px"><tr><td style="padding:24px 28px;background:#1746ae;color:#fff;font-size:16px;font-weight:bold">${escape(brand)}</td></tr><tr><td style="padding:28px"><p style="font-size:11px;letter-spacing:2px;color:#2563eb;font-weight:bold">WORKSPACE REMINDER</p><h1 style="font-size:24px">Follow-up due</h1><p style="line-height:1.6">Hello ${escape(name)}, your scheduled follow-up is due.</p><div style="background:#f1f5f9;border-radius:8px;padding:16px"><strong>${escape(title)}</strong><p style="margin:8px 0 0;color:#475569">${escape(due)} · ${escape(settings.timezone)}</p></div><p style="margin-top:24px;color:#64748b;font-size:12px">Open your workspace to review this follow-up. This is an automated notification.</p></td></tr></table></td></tr></table></body></html>`,
    });
    if (!result.accepted?.length) throw new Error("Recipient was not accepted.");
    return String(result.messageId);
  } finally { transport.close(); }
}
