import { createTransport } from "nodemailer";

function getWorkspaceMailConfig() {
  const host = process.env.WS_SMTP_HOST?.trim();
  const user = process.env.WS_EMAIL?.trim();
  const pass = process.env.WS_PASS;
  const port = Number(process.env.WS_SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port)) throw new Error("Workspace SMTP is not configured.");
  return { host, user, pass, port, fromName: process.env.WS_NAME?.trim() || "Visionary Network Workspace" };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export async function sendWorkspaceInvitationEmail({ to, name, role, acceptUrl }: { to: string; name: string; role: string; acceptUrl: string }) {
  const config = getWorkspaceMailConfig();
  const safeName = escapeHtml(name);
  const safeRole = escapeHtml(role);
  const safeUrl = escapeHtml(acceptUrl);
  const transport = createTransport({
    host: config.host,
    port: config.port,
    secure: true,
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
