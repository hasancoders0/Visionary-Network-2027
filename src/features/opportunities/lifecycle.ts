import { notificationHourDate } from "@/features/follow-ups/notification-hour";
import { getPrismaClient } from "@/lib/database/prisma";
import { Prisma } from "@/generated/prisma/client";

export function parseFollowUpDates(value: unknown, earliest = Date.now(), hour = 9): string[] | null {
  if (!Array.isArray(value) || !value.length || value.length > 5) return null;
  const dates: string[] = [];
  for (const date of value) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const time = notificationHourDate(date, hour);
    if (Number.isNaN(time.getTime()) || new Date(time.getTime() + 21600000).toISOString().slice(0, 10) !== date || time.getTime() < earliest) return null;
    dates.push(date);
  }
  return new Set(dates).size === dates.length ? dates.sort() : null;
}

export async function clearPendingOpportunityFollowUps(tx: Prisma.TransactionClient, id: string) {
  await tx.followUp.deleteMany({ where: { opportunityId: id, projectId: null, status: "SCHEDULED" } });
}

export async function reopenLostOpportunity(tx: Prisma.TransactionClient, id: string, dates: string[], note: string, scheduled = false) {
  const item = await tx.opportunity.findUnique({ where: { id }, include: { lead: true, client: true, owner: { include: { salespersonProfile: true } } } });
  if (!item || item.stage !== "CLOSED_LOST") return false;
  const contact = item.client ?? item.lead;
  const name = item.client?.fullName ?? item.lead?.contactName ?? item.contactNameSnapshot;
  if (!name) return false;
  const safeNote = note.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const updated = await tx.opportunity.updateMany({
    where: { id, stage: "CLOSED_LOST", ...(scheduled ? { reopenAt: { lte: new Date() } } : {}) },
    data: { stage: "DISCOVERY", reopenAt: null, reopenDates: Prisma.DbNull, reopenNote: null,
      notesHtml: [item.notesHtml, "<p>Reopened: " + safeNote + "</p>"].filter(Boolean).join("") },
  });
  if (!updated.count) return false;
  await clearPendingOpportunityFollowUps(tx, id);
  await tx.followUp.createMany({ data: dates.map((date, index) => ({
    opportunityId: id, ownerId: item.ownerId, createdById: item.ownerId, leadId: item.leadId,
    contactClientId: item.clientId, contactName: name, contactEmail: contact?.email ?? null,
    contactPhone: contact?.phone ?? null, title: name + " · Follow-up " + (index + 1),
    channel: item.owner.salespersonProfile?.followUpChannel ?? "EMAIL",
    dueAt: new Date(date + "T09:00:00+06:00"), deliveryEligible: true,
  })) });
  return true;
}

export async function processDueReopens(ownerId?: string) {
  const db = getPrismaClient();
  const due = await db.opportunity.findMany({ where: { stage: "CLOSED_LOST", reopenAt: { lte: new Date() }, ...(ownerId ? { ownerId } : {}) }, select: { id: true, reopenDates: true, reopenNote: true }, take: 100 });
  let count = 0;
  for (const item of due) {
    const dates = Array.isArray(item.reopenDates) ? item.reopenDates.filter((v): v is string => typeof v === "string") : [];
    if (!dates.length || !item.reopenNote) continue;
    if (await db.$transaction((tx) => reopenLostOpportunity(tx, item.id, dates, item.reopenNote!, true))) count++;
  }
  return count;
}
