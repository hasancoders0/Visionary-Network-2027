import { randomUUID, timingSafeEqual } from "node:crypto";
import { getPrismaClient } from "@/lib/database/prisma";
import { sendFollowUpMail, workspaceSmtpReady } from "@/lib/email/follow-up-mail";

export function authorizedFollowUpCron(header: string | null) {
  const secret = process.env.CRON_FOLLOW_UP_SECRET;
  if (!secret || secret.length < 32 || !header?.startsWith("Bearer ")) return false;
  const a = Buffer.from(header.slice(7).trim()), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function processFollowUpNotifications() {
  if (!workspaceSmtpReady()) throw new Error("Workspace SMTP is not configured.");
  const db = getPrismaClient();
  const now = new Date();
  const stale = new Date(now.getTime() - 15 * 60_000);
  // A crashed SMTP attempt has an unknown delivery outcome. Do not resend automatically.
  await db.followUp.updateMany({ where: { status: "SCHEDULED", deliveryRef: { startsWith: "claim:" }, updatedAt: { lt: stale } }, data: { status: "FAILED", deliveryEligible: false, deliveryError: "Delivery outcome unknown. Review before resending.", deliveryRef: null } });
  const rows = await db.followUp.findMany({
    where: { status: "SCHEDULED", deliveryEligible: true, owner: { status: "ACTIVE", OR: [{ salespersonProfile: null }, { salespersonProfile: { followUpChannel: "EMAIL" } }] }, dueAt: { lte: now }, deliveryRef: null },
    include: { owner: { include: { adminProfile: true, salespersonProfile: true, employeeProfile: true } } },
    orderBy: { dueAt: "asc" }, take: 50,
  });
  let sent = 0, failed = 0, skipped = 0;
  for (const row of rows) {
    if (row.owner.salespersonProfile?.followUpChannel === "WHATSAPP") { skipped++; continue; }
    const profile = row.owner.adminProfile ?? row.owner.salespersonProfile ?? row.owner.employeeProfile;
    const to = profile?.businessEmail || row.owner.email;
    const claim = "claim:" + randomUUID();
    const claimed = await db.followUp.updateMany({ where: { id: row.id, status: "SCHEDULED", deliveryEligible: true, deliveryRef: null }, data: { deliveryRef: claim, channel: "EMAIL" } });
    if (!claimed.count) continue;
    try {
      if (!to) throw new Error("No account email.");
      const ref = await sendFollowUpMail(to, profile?.name || "Workspace member", row.title, row.dueAt);
      await db.followUp.updateMany({ where: { id: row.id, deliveryRef: claim }, data: { status: "SENT", sentAt: new Date(), deliveryRef: ref, deliveryEligible: false, deliveryError: null } });
      sent++;
    } catch {
      await db.followUp.updateMany({ where: { id: row.id, deliveryRef: claim }, data: { status: "FAILED", deliveryEligible: false, deliveryRef: null, deliveryError: "Email delivery failed. Check SMTP configuration and recipient address." } });
      failed++;
    }
  }
  return { sent, failed, skipped };
}
