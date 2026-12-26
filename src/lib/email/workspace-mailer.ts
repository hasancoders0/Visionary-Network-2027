import { getSystemSettings } from "@/lib/system/settings";
import { systemDefaults } from "@/lib/system/shared";
import { createTransport } from "nodemailer";

async function getWorkspaceMailConfig() {
  const host = process.env.WS_SMTP_HOST?.trim();
  const user = process.env.WS_EMAIL?.trim();
  const pass = process.env.WS_PASS;
  const port = Number(process.env.WS_SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port)) throw new Error("Workspace SMTP is not configured.");
  const settings = await getSystemSettings().catch(() => systemDefaults);
  return { host, user, pass, port, fromName: settings.senderName };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export async function sendWorkspaceInvitationEmail({ to, name, role, acceptUrl }: { to: string; name: string; role: string; acceptUrl: string }) {
  const config = await getWorkspaceMailConfig();
  const safeName = escapeHtml(name);
  const safeRole = escapeHtml(role);
  const safeUrl = escapeHtml(acceptUrl);
  const transport = createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 30_000,
  });
  try {
    await transport.sendMail({
      from: { name: config.fromName, address: config.user },
      to,
      subject: `Your ${config.fromName} invitation`,
      text: `Hello ${name},\n\nYou have been invited to join ${config.fromName} as ${role}. Accept your invitation within 7 days:\n${acceptUrl}\n\nIf you were not expecting this invitation, you can ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033;max-width:560px;margin:auto"><h2 style="color:#1455e8">You’re invited to ${escapeHtml(config.fromName)}</h2><p>Hello ${safeName},</p><p>You have been invited to join the workspace as <strong>${safeRole}</strong>.</p><p><a href="${safeUrl}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:bold">Accept invitation</a></p><p>This link expires in 7 days. If you were not expecting this invitation, you can ignore this email.</p></div>`,
    });
  } finally {
    transport.close();
  }
}

export async function sendAccountRecoveryEmail(to: string, resetUrl: string) {
  const config = await getWorkspaceMailConfig();
  const transport = createTransport({
    host: config.host, port: config.port, secure: config.port === 465,
    requireTLS: config.port !== 465, auth: { user: config.user, pass: config.pass },
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 30000,
  });
  try {
    const result = await transport.sendMail({
      from: { name: config.fromName, address: config.user }, to,
      subject: "Reset your workspace account",
      text: `Reset your username and password using this link within 30 minutes:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;color:#172033;line-height:1.6"><h2>Account recovery</h2><p>Use the link below to reset your username and password. It expires in 30 minutes.</p><p><a href="${escapeHtml(resetUrl)}" style="background:#2563eb;color:white;padding:12px 18px;border-radius:6px;text-decoration:none">Reset account</a></p><p>If you did not request this, ignore this email.</p></div>`,
    });
    if (!result.accepted?.length) throw new Error("Email was not accepted.");
  } finally { transport.close(); }
}
