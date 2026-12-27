import { transactionalEmail } from "@/lib/email/transactional-template";
import { createTransport } from "nodemailer";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/database/prisma";
import { getMailboxConfig, connectMailbox, resolveFolderPath } from "@/lib/email/mailbox";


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
        const content = transactionalEmail({ category: "Website inquiry", title: subject, intro: "Hello " + (admin ? "team" : inquiry.name) + ". " + message, details: [{ label: admin ? "Inquiry details" : "Interested in", value: detail || "General inquiry" }, { label: "Reference", value: inquiry.id }], note: admin ? "Review this inquiry in your workspace." : "Our team will review your inquiry and get back to you." });
        const mail = { from: { name: config.fromName, address: config.user }, to: admin ? config.user : inquiry.email, ...(admin ? { replyTo: inquiry.email } : {}), subject, ...content };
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
