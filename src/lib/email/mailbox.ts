import { ImapFlow } from "imapflow";
import PostalMime from "postal-mime";

export const EMAIL_FOLDERS = ["inbox", "starred", "sent", "drafts"] as const;
export type EmailFolder = (typeof EMAIL_FOLDERS)[number];

export function isEmailFolder(value: string): value is EmailFolder {
  return EMAIL_FOLDERS.includes(value as EmailFolder);
}

export function getMailboxConfig() {
  const host = process.env.INQ_IMAP_HOST?.trim();
  const smtpHost = process.env.INQ_SMTP_HOST?.trim() || host;
  const user = process.env.INQ_EMAIL?.trim();
  const pass = process.env.INQ_PASS;
  const imapPort = Number(process.env.INQ_IMAP_PORT || 993);
  const smtpPort = Number(process.env.INQ_SMTP_PORT || 465);
  if (!host || !smtpHost || !user || !pass || !Number.isInteger(imapPort) || !Number.isInteger(smtpPort)) {
    throw new Error("The inquiries mailbox environment variables are incomplete.");
  }
  return { host, smtpHost, user, pass, imapPort, smtpPort, fromName: process.env.INQ_NAME?.trim() || "Visionary Network" };
}

export async function connectMailbox() {
  const config = getMailboxConfig();
  const client = new ImapFlow({
    host: config.host,
    port: config.imapPort,
    secure: true,
    auth: { user: config.user, pass: config.pass },
    logger: false,
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 30_000,
  });
  await client.connect();
  return client;
}

export async function resolveFolderPath(client: ImapFlow, folder: EmailFolder) {
  const mailboxes = await client.list();
  if (folder === "inbox" || folder === "starred") {
    return mailboxes.find((mailbox) => mailbox.specialUse?.toLowerCase() === "\\inbox")?.path ?? "INBOX";
  }
  const specialUse = folder === "sent" ? "\\sent" : "\\drafts";
  const found = mailboxes.find((mailbox) => mailbox.specialUse?.toLowerCase() === specialUse);
  if (found) return found.path;
  const names = folder === "sent" ? ["sent", "sentitems", "sentmessages"] : ["drafts", "draft"];
  const fallback = mailboxes.find((mailbox) => names.includes(mailbox.path.toLowerCase().split(/[./]/).at(-1)?.replace(/[^a-z]/g, "") ?? ""));
  if (!fallback) throw new Error(`The ${folder} mailbox folder was not found.`);
  return fallback.path;
}

export function addressText(addresses?: Array<{ name?: string | null; address?: string | null }> | null) {
  return (addresses ?? []).map((item) => item.name ? `${item.name} <${item.address ?? ""}>` : item.address ?? "").filter(Boolean).join(", ");
}

export function plainTextFromHtml(html: string) {
  return html
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, " ")
    .replace(/<\s*br\s*\/?>|<\/\s*(p|div|li|tr|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function parseEmailSource(source: Buffer | Uint8Array) {
  return PostalMime.parse(source);
}
