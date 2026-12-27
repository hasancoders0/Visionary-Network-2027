import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import sanitizeHtml from "sanitize-html";
import { isNotificationHour, notificationHourDate } from "@/features/follow-ups/notification-hour";
import { defaultFollowUpDates } from "@/features/follow-ups/follow-up-types";
import { processDueReopens } from "@/features/opportunities/lifecycle";

const localFollowUpDate = (date: Date) => new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString();
const validDate = (date: unknown): date is string => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const validId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    await processDueReopens(user.role === "ADMIN" ? undefined : user.id);
    const prisma = getPrismaClient();
    const params = new URL(request.url).searchParams;
    const id = params.get("id");
    const view = Boolean(id && params.get("view") === "1");
    if (id && !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid opportunity ID." }, { status: 400 });
    const [leads, clients, services, owners, opportunity] = await Promise.all([
      prisma.lead.findMany({ where: view ? { opportunities: { some: { id: id!, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) } } } : user.role === "ADMIN" ? { convertedClientId: null } : { convertedClientId: null, OR: [{ ownerId: user.id }, ...(id ? [{ opportunities: { some: { id, ownerId: user.id } } }] : [])] }, select: { id: true, contactName: true, companyName: true, email: true, phone: true }, orderBy: { contactName: "asc" } }),
      prisma.clientProfile.findMany({ where: view ? { opportunities: { some: { id: id!, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) } } } : {}, select: { id: true, fullName: true, companyName: true, email: true, phone: true, registrationStatus: true }, orderBy: { fullName: "asc" } }),
      prisma.service.findMany({ where: view ? { opportunities: { some: { id: id!, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) } } } : { status: "PUBLISHED" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
      prisma.user.findMany({ where: view ? { opportunitiesOwned: { some: { id: id!, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) } } } : { status: "ACTIVE", role: { in: ["ADMIN", "SALESPERSON"] }, ...(user.role === "ADMIN" ? {} : { id: user.id }) }, select: { id: true, email: true, role: true, preferredNotificationHour: true, adminProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } }, orderBy: { email: "asc" } }),
      id ? prisma.opportunity.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, include: { project: { select: { id: true } }, followUps: { select: { id: true, dueAt: true, status: true }, orderBy: { dueAt: "asc" } } } }) : null,
    ]);
    if (id && !opportunity) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    return NextResponse.json({ viewerRole: user.role, viewerId: user.id, leads, clients, services,
      owners: owners.map((owner) => ({ id: owner.id, hour: owner.preferredNotificationHour, name: owner.adminProfile?.name ?? owner.salespersonProfile?.name ?? owner.email ?? "Team member" })),
      opportunity: opportunity ? { id: opportunity.id, projectId: opportunity.project?.id ?? null, leadId: opportunity.leadId, clientId: opportunity.clientId, serviceId: opportunity.serviceId, serviceTypeSnapshot: opportunity.serviceTypeSnapshot, ownerId: opportunity.ownerId, currency: opportunity.currency, estimatedValue: opportunity.estimatedValue.toString(), stage: opportunity.stage, notes: opportunity.notesHtml ?? "", followUps: opportunity.followUps.map((item) => ({ id: item.id, date: localFollowUpDate(item.dueAt).slice(0, 10), hour: Number(localFollowUpDate(item.dueAt).slice(11, 13)), status: item.status })) } : null
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[opportunity-editor] load failed", error);
    return NextResponse.json({ error: "Could not load opportunity details." }, { status: 503 });
  }
}

async function save(request: Request, editing: boolean) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const body = await request.json() as Record<string, unknown>;
    const str = (key: string) => typeof body[key] === "string" ? (body[key] as string).trim() : "";
    if (user.role === "SALESPERSON" && str("ownerId") && str("ownerId") !== user.id) return NextResponse.json({ error: "You can assign opportunities only to yourself." }, { status: 403 });
    const id = str("id"), contactType = str("contactType"), contactId = str("contactId"), serviceId = str("serviceId"), ownerId = user.role === "ADMIN" ? str("ownerId") : user.id;
    const currency = str("currency"), value = Number(str("estimatedValue")), notes = str("notes");
    if (![contactId, serviceId, ownerId, ...(editing ? [id] : [])].every((v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) ||
      !["lead", "client"].includes(contactType) || !["USD", "BDT", "EUR", "GBP", "AED"].includes(currency) || !Number.isFinite(value) || value <= 0 || value >= 10000000000 || notes.length > 100000) {
      return NextResponse.json({ error: "Choose a valid contact, service, owner, currency and value." }, { status: 400 });
    }
    const prisma = getPrismaClient();
    const [contact, service, owner, current] = await Promise.all([
      contactType === "lead" ? prisma.lead.findFirst({ where: { id: contactId, ...(user.role === "ADMIN" ? {} : { OR: [{ ownerId: user.id }, ...(editing ? [{ opportunities: { some: { id, ownerId: user.id } } }] : [])] }) }, select: { contactName: true, email: true, phone: true } }).then((item) => item ? { name: item.contactName, email: item.email, phone: item.phone } : null) : prisma.clientProfile.findUnique({ where: { id: contactId }, select: { fullName: true, email: true, phone: true } }).then((item) => item ? { name: item.fullName, email: item.email, phone: item.phone } : null),
      prisma.service.findFirst({ where: { id: serviceId, status: "PUBLISHED" }, select: { title: true } }),
      prisma.user.findFirst({ where: { id: ownerId, status: "ACTIVE", role: { in: ["ADMIN", "SALESPERSON"] } }, select: { id: true, preferredNotificationHour: true, salespersonProfile: { select: { followUpChannel: true } } } }),
      editing ? prisma.opportunity.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, select: { id: true, stage: true } }) : null,
    ]);
    if (editing && !current) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    if (current?.stage === "CLOSED_WON") return NextResponse.json({ error: "A won opportunity cannot be reassigned or edited here." }, { status: 409 });
    if (!contact || !service || !owner) return NextResponse.json({ error: "The selected contact, service or owner is unavailable." }, { status: 400 });
    const dates = editing ? [] : Array.isArray(body.followUps) ? body.followUps.filter(validDate).slice(0, 5) : defaultFollowUpDates().map((slot) => slot.date);
    type Slot = { id?: string; active: boolean; date: string };
    let slots: Slot[] | null = null;
    if (editing && body.followUps !== undefined) {
      if (!Array.isArray(body.followUps) || body.followUps.length > 100 || !body.followUps.every((slot: unknown) => {
        if (!slot || typeof slot !== "object") return false;
        const item = slot as Slot;
        return typeof item.active === "boolean" && (item.id === undefined || validId(item.id)) && (!item.active || validDate(item.date));
      })) return NextResponse.json({ error: "Check the follow-up dates." }, { status: 400 });
      slots = body.followUps as Slot[];
      const ids = slots.flatMap((slot) => slot.id ? [slot.id] : []);
      const activeDates = slots.filter((slot) => slot.active).map((slot) => slot.date);
      if (new Set(ids).size !== ids.length || new Set(activeDates).size !== activeDates.length) return NextResponse.json({ error: "Follow-up dates and entries must be unique." }, { status: 400 });
    }
    if (!editing && !dates.length) return NextResponse.json({ error: "Select at least one follow-up date." }, { status: 400 });
    const safeNotes = sanitizeHtml(notes, { allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "h4", "ul", "ol", "li", "a", "blockquote", "div", "img"], allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "width", "height"], div: ["data-layout"] }, allowedSchemes: ["http", "https", "mailto", "tel"], allowProtocolRelative: false });
    const data = { leadId: contactType === "lead" ? contactId : null, clientId: contactType === "client" ? contactId : null, serviceId, ownerId, serviceTypeSnapshot: service.title, currency: currency as "USD" | "BDT" | "EUR" | "GBP" | "AED", estimatedValue: value, notesHtml: safeNotes || null, contactNameSnapshot: null, companySnapshot: null, contactEmailSnapshot: null, contactPhoneSnapshot: null };
    const result = await prisma.$transaction(async (tx) => {
      if (editing) {
        if (slots) {
          const ids = slots.flatMap((slot) => slot.id ? [slot.id] : []);
          const existing = await tx.followUp.findMany({ where: { id: { in: ids }, opportunityId: id, status: "SCHEDULED" }, select: { id: true, dueAt: true } });
          if (existing.length !== ids.length) throw new Error("FOLLOW_UP_CHANGED");
          const byId = new Map(existing.map((item) => [item.id, item]));
          const firstScheduled = slots.find((slot) => slot.id);
          const firstDue = firstScheduled?.id ? byId.get(firstScheduled.id)?.dueAt : undefined;
          const defaultHour = isNotificationHour(body.notificationHour) ? body.notificationHour : firstDue ? Number(localFollowUpDate(firstDue).slice(11, 13)) : owner.preferredNotificationHour;
          for (const [index, slot] of slots.entries()) {
            if (slot.id) {
              const previous = byId.get(slot.id)!;
              const local = localFollowUpDate(previous.dueAt);
              const hour = isNotificationHour(body.notificationHour) ? body.notificationHour : Number(local.slice(11, 13));
              const dueAt = local.slice(0, 10) === slot.date && !isNotificationHour(body.notificationHour) ? previous.dueAt : notificationHourDate(slot.date, hour);
              const changed = await tx.followUp.updateMany({ where: { id: slot.id, opportunityId: id, status: "SCHEDULED" }, data: slot.active ? { dueAt } : { status: "CANCELLED", deliveryEligible: false } });
              if (changed.count !== 1) throw new Error("FOLLOW_UP_CHANGED");
            } else if (slot.active) {
              await tx.followUp.create({ data: { ownerId, createdById: user.id, opportunityId: id, leadId: data.leadId, contactClientId: data.clientId, title: contact.name + " · Follow-up " + (index + 1), contactName: contact.name, contactEmail: contact.email, contactPhone: contact.phone, channel: owner.salespersonProfile?.followUpChannel ?? "EMAIL", dueAt: notificationHourDate(slot.date, defaultHour), deliveryEligible: true } });
            }
          }
        }
        const updated = await tx.opportunity.update({ where: { id }, data, select: { id: true } });
        await tx.followUp.updateMany({ where: { opportunityId: id }, data: { ownerId } });
        await tx.followUp.updateMany({ where: { opportunityId: id, status: "SCHEDULED" }, data: { ownerId, leadId: data.leadId, contactClientId: data.clientId, contactName: contact.name, contactEmail: contact.email, contactPhone: contact.phone } });
        return updated;
      }
      const created = await tx.opportunity.create({ data: { ...data, createdById: user.id }, select: { id: true } });
      if (dates.length) await tx.followUp.createMany({ data: dates.map((date, index) => ({ ownerId, createdById: user.id, opportunityId: created.id, leadId: data.leadId, contactClientId: data.clientId, title: contact.name + " · Follow-up " + (index + 1), contactName: contact.name, contactEmail: contact.email, contactPhone: contact.phone, channel: owner.salespersonProfile?.followUpChannel ?? "EMAIL", dueAt: notificationHourDate(date, isNotificationHour(body.notificationHour) ? body.notificationHour : owner.preferredNotificationHour), deliveryEligible: true })) });
      return created;
    });
    return NextResponse.json(result, { status: editing ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "FOLLOW_UP_CHANGED") return NextResponse.json({ error: "A follow-up changed while you were editing. Reload and try again." }, { status: 409 });
    console.error("[opportunity-editor] save failed", error);
    return NextResponse.json({ error: "Could not save this opportunity." }, { status: 503 });
  }
}

export async function POST(request: Request) { return save(request, false); }
export async function PUT(request: Request) { return save(request, true); }
