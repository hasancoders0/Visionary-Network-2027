import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import sanitizeHtml from "sanitize-html";
import { billingTermsSchema, validProjectBilling } from "@/features/billing/types";
import { projectCurrencies } from "@/features/projects/project-options";
import { clearPendingOpportunityFollowUps } from "@/features/opportunities/lifecycle";
const budgetTypes = ["FIXED_PRICE", "HOURLY", "RETAINER", "NO_BUDGET"] as const;
type BudgetType = typeof budgetTypes[number];

const validId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const body = await request.json() as Record<string, unknown>;
  const id = body.opportunityId;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const brief = typeof body.brief === "string" ? body.brief.trim() : "";
  const terms = billingTermsSchema.safeParse(body.billingTerms);
  if (body.billingTerms != null && !terms.success) return NextResponse.json({ error: "Check payment terms." }, { status: 400 });
  const budgetType = typeof body.budgetType === "string" && budgetTypes.includes(body.budgetType as BudgetType) ? body.budgetType as BudgetType : null;
  const budget = typeof body.budget === "string" && /^\d{1,10}(\.\d{1,2})?$/.test(body.budget) ? Number(body.budget) : NaN;
  if (!budgetType || (budgetType !== "NO_BUDGET" && (!Number.isFinite(budget) || budget <= 0))) return NextResponse.json({ error: "Enter a valid budget." }, { status: 400 });
  const currency = projectCurrencies.find(c => c === body.currency);
  if (!terms.success || !terms.data.billingType || !validProjectBilling(terms.data, budgetType === "NO_BUDGET" ? null : budget, budgetType) ||
      (budgetType !== "NO_BUDGET" && !currency)) return NextResponse.json({ error: "Complete the billing type, currency and payment details." }, { status: 400 });
  const parseDate = (value: unknown) => {
    if (value === "" || value == null) return null;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : false;
  };
  const startDate = parseDate(body.startDate);
  const completionDate = parseDate(body.completionDate);
  if (startDate === false || completionDate === false || (startDate && completionDate && completionDate < startDate)) return NextResponse.json({ error: "Check the requested project dates." }, { status: 400 });
  if (!validId(id) || !name || name.length > 180 || !note || note.length > 5000 || !brief || brief.length > 20000) return NextResponse.json({ error: "Add a project name, deal note and project brief." }, { status: 400 });
  try {
    const db = getPrismaClient();
    const project = await db.$transaction(async (tx) => {
      const opportunity = await tx.opportunity.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, include: { lead: true, client: true, convertedClient: true, project: { select: { id: true } } } });
      if (!opportunity) throw new Error("NOT_FOUND");
      if (opportunity.project) throw new Error("EXISTS");
      if (!["DISCOVERY", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON"].includes(opportunity.stage)) throw new Error("STAGE");
      let client = opportunity.client ?? opportunity.convertedClient;
      if (!client && opportunity.lead) {
        const lead = opportunity.lead;
        await tx.$queryRaw`SELECT 1 FROM "Lead" WHERE "id" = ${lead.id}::uuid FOR UPDATE`;
        const currentLead = await tx.lead.findUnique({ where: { id: lead.id }, select: { convertedClientId: true } });
        if (currentLead?.convertedClientId) client = await tx.clientProfile.findUnique({ where: { id: currentLead.convertedClientId } });
        const email = lead.email?.trim().toLowerCase() || null;
        if (!client) client = email ? await tx.clientProfile.findUnique({ where: { email } }) : null;
        if (!client) client = await tx.clientProfile.create({ data: { fullName: lead.contactName, email, companyName: lead.companyName, phone: lead.phone, location: lead.location, source: lead.source } });
      }
      if (!client) throw new Error("CONTACT");
      if (opportunity.lead) await tx.lead.update({ where: { id: opportunity.lead.id }, data: { convertedClientId: client.id, status: "CONVERTED" } });
      const safeNote = sanitizeHtml(note, { allowedTags: [], allowedAttributes: {} });
      const safeBrief = sanitizeHtml(brief, { allowedTags: [], allowedAttributes: {} });
      await tx.opportunity.update({ where: { id }, data: { stage: "CLOSED_WON", convertedClientId: client.id, notesHtml: [opportunity.notesHtml, "<p>Deal note: " + safeNote + "</p>"].filter(Boolean).join("") } });
      await clearPendingOpportunityFollowUps(tx, id);
      return tx.project.create({ data: { name, clientId: client.id, opportunityId: id, serviceId: opportunity.serviceId, serviceTypeSnapshot: opportunity.serviceTypeSnapshot, createdById: user.id, status: "IN_REVIEW", billingTerms: terms.data, startDate, completionDate, briefHtml: "<p>" + safeBrief + "</p>", budgetType, budgetAmount: budgetType === "NO_BUDGET" ? null : budget, currency: budgetType === "NO_BUDGET" ? null : currency }, select: { id: true } });
    });
    return NextResponse.json({ projectId: project.id }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const messages: Record<string, string> = { NOT_FOUND: "Opportunity not found.", EXISTS: "A project already exists for this opportunity.", STAGE: "This opportunity cannot be won.", CONTACT: "Link a client or lead first.", CONTACT_EMAIL: "Add an email to the contact before submitting the project request." };
    return NextResponse.json({ error: messages[code] ?? "Could not submit the project request." }, { status: code === "NOT_FOUND" ? 404 : messages[code] ? 409 : 503 });
  }
}
