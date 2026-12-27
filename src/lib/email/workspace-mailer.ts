import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { createTransport } from "nodemailer";
import { transactionalEmail } from "@/lib/email/transactional-template";

async function getWorkspaceMailConfig() {
  const host = process.env.WS_SMTP_HOST?.trim();
  const user = process.env.WS_EMAIL?.trim();
  const pass = process.env.WS_PASS;
  const port = Number(process.env.WS_SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port)) throw new Error("Workspace SMTP is not configured.");
  const settings = await getSystemSettings().catch(() => systemDefaults);
  return { host, user, pass, port, fromName: settings.senderName };
}

async function sendWorkspaceMessage(to: string, subject: string, message: { html: string; text: string }) {
  const config = await getWorkspaceMailConfig();
  const transport = createTransport({
    host: config.host, port: config.port, secure: config.port === 465,
    requireTLS: config.port !== 465, auth: { user: config.user, pass: config.pass },
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 30000,
  });
  try {
    const result = await transport.sendMail({ from: { name: config.fromName, address: config.user }, to, subject, ...message });
    if (!result.accepted?.length) throw new Error("Email was not accepted.");
  } finally { transport.close(); }
}

export async function sendWorkspaceInvitationEmail({ to, name, role, acceptUrl }: { to: string; name: string; role: string; acceptUrl: string }) {
  const message = transactionalEmail({
    category: "Workspace invitation", title: "You’re invited",
    intro: `Hello ${name}, you have been invited to join the Visionary Network workspace.`,
    details: [{ label: "Role", value: role }],
    action: { label: "Accept invitation", url: acceptUrl },
    note: "This invitation expires in 7 days. If you were not expecting it, you can safely ignore this email.",
  });
  await sendWorkspaceMessage(to, "Your Visionary Network invitation", message);
}

export async function sendAccountRecoveryEmail(to: string, resetUrl: string) {
  const message = transactionalEmail({
    category: "Account security", title: "Reset your workspace account",
    intro: "Use the secure link below to reset your workspace username and password.",
    action: { label: "Reset account", url: resetUrl },
    note: "This link expires in 30 minutes. If you did not request a reset, you can safely ignore this email.",
  });
  await sendWorkspaceMessage(to, "Reset your workspace account", message);
}
