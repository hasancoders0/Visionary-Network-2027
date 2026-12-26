import { nextDayNotification } from "@/features/follow-ups/notification-hour";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import sanitizeHtml from "sanitize-html";
import { billingTermsSchema, validProjectBilling } from "@/features/billing/types";
import { projectCurrencies } from "@/features/projects/project-options";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const projectId = params.get("projectId");
  if (projectId) {
    if (!uuid.test(projectId)) return NextResponse.json({ error: "Invalid project." }, { status: 400 });
    const project = await getPrismaClient().project.findFirst({ where: { id: projectId, ...(user.role === "ADMIN" ? {} : { opportunity: { ownerId: user.id } }) }, select: { opportunityId: true, status: true, revisionRequestedAt: true, reviewFeedback: true } });
    if (!project) return NextResponse.json({ error: "Project unavailable." }, { status: 404 });
    return NextResponse.json({ opportunityId: project.opportunityId, inReview: project.status === "IN_REVIEW", revisionRequested: Boolean(project.revisionRequestedAt), feedback: project.reviewFeedback }, { headers: { "Cache-Control": "no-store" } });
  }
  const id = params.get("opportunityId");
  if (!id || !uuid.test(id)) return NextResponse.json({ error: "Invalid opportunity." }, { status: 400 });
  const project = await getPrismaClient().project.findFirst({ where: { opportunityId: id, ...(user.role === "ADMIN" ? {} : { opportunity: { ownerId: user.id } }) } });
  return NextResponse.json({ revision: project?.revisionRequestedAt ? {
    name: project.name, brief: sanitizeHtml(project.briefHtml ?? "", { allowedTags: [], allowedAttributes: {} }),
    billingTerms: project.billingTerms, budgetType: project.budgetType, budget: project.budgetAmount?.toString() ?? "", currency: project.currency,
    startDate: project.startDate?.toISOString().slice(0, 10) ?? "", completionDate: project.completionDate?.toISOString().slice(0, 10) ?? "",
    feedback: project.reviewFeedback,
  } : null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  try {
    const body = await request.json() as { projectId?: string; feedback?: string };
    const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
    if (!body.projectId || !uuid.test(body.projectId) || !feedback || feedback.length > 5000) return NextResponse.json({ error: "Enter revision feedback." }, { status: 400 });
    const db = getPrismaClient();
    await db.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: body.projectId }, include: { opportunity: { include: { owner: { include: { salespersonProfile: true } }, lead: true, client: true } }, client: true } });
      if (!project || project.status !== "IN_REVIEW" || !project.opportunity || project.revisionRequestedAt) throw new Error("UNAVAILABLE");
      const updated = await tx.project.updateMany({ where: { id: project.id, status: "IN_REVIEW", revisionRequestedAt: null }, data: { reviewFeedback: feedback, revisionRequestedAt: new Date() } });
      if (!updated.count) throw new Error("UNAVAILABLE");
      const opp = project.opportunity;
      await tx.followUp.create({ data: {
        ownerId: opp.ownerId, createdById: user.id, opportunityId: opp.id, projectId: project.id,
        leadId: opp.leadId, contactClientId: project.clientId, contactName: project.client.fullName,
        contactEmail: project.client.email, contactPhone: project.client.phone,
        title: "Project revision · " + project.name, dueAt: nextDayNotification(opp.owner.preferredNotificationHour),
        channel: opp.owner.salespersonProfile?.followUpChannel ?? "EMAIL", deliveryEligible: true,
      } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.message === "UNAVAILABLE" ? "This request is unavailable or already returned." : "Could not request revisions." }, { status: 409 });
  }
}

export async function PUT(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const id = typeof body.opportunityId === "string" ? body.opportunityId : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const brief = typeof body.brief === "string" ? body.brief.trim() : "";
    const types = ["FIXED_PRICE", "HOURLY", "RETAINER", "NO_BUDGET"] as const;
    const terms = billingTermsSchema.safeParse(body.billingTerms);
    if (body.billingTerms != null && !terms.success) return NextResponse.json({ error: "Check payment terms." }, { status: 400 });
    const budgetType = types.find((t) => t === body.budgetType);
    const budget = typeof body.budget === "string" && /^\d{1,10}(\.\d{1,2})?$/.test(body.budget) ? Number(body.budget) : NaN;
    const currency = projectCurrencies.find(c => c === body.currency);
    if (!budgetType || !terms.success || !terms.data.billingType || !validProjectBilling(terms.data, budgetType === "NO_BUDGET" ? null : budget, budgetType) ||
        (budgetType !== "NO_BUDGET" && !currency)) return NextResponse.json({ error: "Complete the billing type, currency and payment details." }, { status: 400 });
    const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v ? new Date(v) : v === "" ? null : false;
    const startDate = date(body.startDate), completionDate = date(body.completionDate);
    if (!uuid.test(id) || !name || name.length > 180 || !brief || brief.length > 20000 || !budgetType || (budgetType !== "NO_BUDGET" && !(budget > 0)) || startDate === false || completionDate === false || (startDate && completionDate && completionDate < startDate)) return NextResponse.json({ error: "Check project details and dates." }, { status: 400 });
    const db = getPrismaClient();
    const projectId = await db.$transaction(async (tx) => {
      const project = await tx.project.findFirst({ where: { opportunityId: id, status: "IN_REVIEW", revisionRequestedAt: { not: null }, ...(user.role === "ADMIN" ? {} : { opportunity: { ownerId: user.id } }) }, include: { opportunity: true } });
      if (!project?.opportunity) throw new Error("UNAVAILABLE");
      const updated = await tx.project.updateMany({ where: { id: project.id, revisionRequestedAt: { not: null } }, data: {
        name, briefHtml: "<p>" + sanitizeHtml(brief, { allowedTags: [], allowedAttributes: {} }) + "</p>",
        ...(terms.success ? { billingTerms: terms.data } : {}), budgetType, budgetAmount: budgetType === "NO_BUDGET" ? null : budget,
        currency: budgetType === "NO_BUDGET" ? null : currency,
        startDate, completionDate, revisionRequestedAt: null, reviewFeedback: null,
      } });
      if (!updated.count) throw new Error("UNAVAILABLE");
      await tx.followUp.updateMany({ where: { projectId: project.id, status: "SCHEDULED" }, data: { status: "COMPLETED", deliveryEligible: false } });
      return project.id;
    });
    return NextResponse.json({ projectId });
  } catch {
    return NextResponse.json({ error: "Revision request unavailable or could not be saved." }, { status: 409 });
  }
}
