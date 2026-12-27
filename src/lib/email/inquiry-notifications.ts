import { createTransport } from "nodemailer";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/database/prisma";
import { getMailboxConfig, connectMailbox, resolveFolderPath } from "@/lib/email/mailbox";

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function enqueueInquiryMail(tx: Prisma.TransactionClient, inquiryId: string) {
  await tx.$executeRaw`INSERT INTO "InquiryMailOutbox" ("id", "inquiryId", "kind") VALUES (${randomUUID()}::uuid, ${inquiryId}::uuid, 'ADMIN'), (${randomUUID()}::uuid, ${inquiryId}::uuid, 'CONFIRMATION') ON CONFLICT ("inquiryId", "kind") DO NOTHING`;
}

export async function processInquiryMail(inquiryId?: string) {
  const db = getPrismaClient();
  const config = getMailboxConfig();
  const rows = await db.$queryRaw<Array<{ id: string; inquiryId: string; kind: string }>>`
    UPDATE "InquiryMailOutbox" SET "claimedAt" = CURRENT_TIMESTAMP, "attempts" = "attempts" + 1
    WHERE "id" IN (
      SELECT "id" FROM "InquiryMailOutbox"
      WHERE "sentAt" IS NULL AND NOT "failed" AND "availableAt" <= CURRENT_TIMESTAMP
      AND ("claimedAt" IS NULL OR "claimedAt" < CURRENT_TIMESTAMP - INTERVAL '15 minutes')
      AND (${inquiryId ?? null}::uuid IS NULL OR "inquiryId" = ${inquiryId ?? null}::uuid)
      ORDER BY "availableAt" LIMIT 20 FOR UPDATE SKIP LOCKED
    ) RETURNING "id", "inquiryId", "kind"`;
  let sent = 0, failed = 0;
  const smtp = createTransport({ host: config.smtpHost, port: config.smtpPort, secure: config.smtpPort === 465, requireTLS: config.smtpPort !== 465, auth: { user: config.user, pass: config.pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 30000 });
  try {
    for (const row of rows) {
      try {
        const inquiry = await db.projectInquiry.findUnique({ where: { id: row.inquiryId } });
        if (!inquiry) continue;
        const admin = row.kind === "ADMIN";
        const subject = admin ? "New website inquiry" : "We received your inquiry";
        const message = admin ? "A new inquiry has been submitted." : "Thank you for contacting Visionary Network. Our team has received your inquiry and will review it.";
        const detail = admin ? [inquiry.name, inquiry.email, inquiry.company, inquiry.itemName].filter(Boolean).join(" · ") : inquiry.itemName;
        const mail = { from: { name: config.fromName, address: config.user }, to: admin ? config.user : inquiry.email, ...(admin ? { replyTo: inquiry.email } : {}), subject,
          text: `Hello ${admin ? "team" : inquiry.name},\n\n${message}\n\n${detail}\nReference: ${inquiry.id}\n\n${config.fromName}`,
          html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;border:1px solid #dbe3ef;border-radius:10px;overflow:hidden"><div style="background:#1746ae;color:white;padding:20px 24px;font-weight:bold">${escape(config.fromName)}</div><div style="padding:24px"><h2>${subject}</h2><p>Hello ${escape(admin ? "team" : inquiry.name)},</p><p>${message}</p><div style="background:#f1f5f9;padding:14px;border-radius:6px">${escape(detail)}<p style="font-size:12px;color:#64748b">Reference: ${inquiry.id}</p></div></div></div>` };
        const result = await smtp.sendMail(mail);
        if (!result.accepted?.length) throw new Error("Recipient not accepted");
        await db.$executeRaw`UPDATE "InquiryMailOutbox" SET "sentAt" = CURRENT_TIMESTAMP, "claimedAt" = NULL WHERE "id" = ${row.id}::uuid`;
        sent++;
        // Sent-folder copy is best effort. SMTP acceptance must never be retried for an IMAP failure.
        try {
          const composer = createTransport({ streamTransport: true, buffer: true });
          const raw = await composer.sendMail({ ...mail, messageId: result.messageId });
          const imap = await connectMailbox();
          try { await imap.append(await resolveFolderPath(imap, "sent"), raw.message as Buffer, ["\\Seen"], new Date()); }
          finally { await imap.logout().catch(() => undefined); composer.close(); }
        } catch { console.error("[inquiry-mail] Sent copy unavailable"); }
      } catch {
        await db.$executeRaw`UPDATE "InquiryMailOutbox" SET "claimedAt" = NULL, "failed" = ("attempts" >= 5), "availableAt" = CURRENT_TIMESTAMP + INTERVAL '15 minutes' WHERE "id" = ${row.id}::uuid AND "sentAt" IS NULL`;
        failed++;
      }
    }
  } finally { smtp.close(); }
  return { sent, failed };
}
