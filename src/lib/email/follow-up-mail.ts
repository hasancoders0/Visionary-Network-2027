import { transactionalEmail } from "@/lib/email/transactional-template";
import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { createTransport } from "nodemailer";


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
      ...transactionalEmail({ category: "Workspace reminder", title: "Follow-up due", intro: "Hello " + name + ", your scheduled follow-up is due.", details: [{ label: "Follow-up", value: title }, { label: "Due", value: due + " (" + settings.timezone + ")" }], note: "Open your workspace to review this follow-up. This is an automated notification." }),
    });
    if (!result.accepted?.length) throw new Error("Recipient was not accepted.");
    return String(result.messageId);
  } finally { transport.close(); }
}
