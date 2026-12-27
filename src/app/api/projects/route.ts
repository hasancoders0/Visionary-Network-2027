import { billingTermsSchema, validProjectBilling } from "@/features/billing/types";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { getInternalProjectAccount, INTERNAL_PROJECT_EMAIL } from "@/features/projects/project-work-type";

const statuses = { Planning: "PLANNING", "In progress": "IN_PROGRESS", Revisions: "REVISIONS", "On hold": "ON_HOLD", Completed: "COMPLETED", Cancelled: "CANCELLED" } as const;
const budgetTypes = { "Fixed price": "FIXED_PRICE", Hourly: "HOURLY", Retainer: "RETAINER", "No budget": "NO_BUDGET" } as const;
const currencies = ["USD", "EUR", "GBP", "BDT", "AED"] as const;
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const dateOnly = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to create a project." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can create a project." }, { status: 403 });

    const body = await request.json() as Record<string, unknown>;
    const workType = body.workType ?? "CLIENT";
    if (workType !== "CLIENT" && workType !== "INTERNAL") return NextResponse.json({ error: "Choose a valid project type." }, { status: 400 });
    const internal = workType === "INTERNAL";
    const terms = billingTermsSchema.safeParse(body.billingTerms);
    if (body.billingTerms != null && !terms.success) return NextResponse.json({ error: "Check billing terms." }, { status: 400 });
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const clientName = typeof body.clientName === "string" ? body.clientName.trim() : "";
    const clientEmail = typeof body.clientEmail === "string" ? body.clientEmail.trim().toLowerCase() : "";
    const serviceType = typeof body.serviceType === "string" ? body.serviceType.trim() : "";
    const startDate = dateOnly(body.startDate);
    const completionDate = body.completionDate ? dateOnly(body.completionDate) : null;
    const status = typeof body.status === "string" && body.status in statuses ? statuses[body.status as keyof typeof statuses] : null;
    const budgetType = typeof body.budgetType === "string" && body.budgetType in budgetTypes ? budgetTypes[body.budgetType as keyof typeof budgetTypes] : null;
    const teamMemberIds = Array.isArray(body.teamMemberIds) && body.teamMemberIds.every((id): id is string => typeof id === "string" && isUuid(id)) ? [...new Set(body.teamMemberIds)] : null;
    const budget = typeof body.budget === "string" || typeof body.budget === "number" ? String(body.budget).trim() : "";
    const currency = typeof body.currency === "string" && currencies.includes(body.currency as typeof currencies[number]) ? body.currency : null;
    const briefHtml = typeof body.briefHtml === "string" ? body.briefHtml : "";
    const gitRepoUrl = typeof body.gitRepoUrl === "string" ? body.gitRepoUrl.trim() : "";
    const assets = Array.isArray(body.assets) ? body.assets.filter((asset): asset is { label: string; url: string } => Boolean(asset && typeof asset === "object" && typeof (asset as { label?: unknown }).label === "string" && typeof (asset as { url?: unknown }).url === "string" && (asset as { label: string }).label.trim() && (asset as { url: string }).url.trim())).map((asset) => ({ label: asset.label.trim().slice(0, 120), url: asset.url.trim().slice(0, 2048) })) : [];

    if (!name || name.length > 180 || (!internal && (!clientName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) || clientEmail === INTERNAL_PROJECT_EMAIL)) || !startDate || Number.isNaN(startDate.getTime()) || (Boolean(body.completionDate) && (!completionDate || Number.isNaN(completionDate.getTime()))) || !status || (!internal && (!budgetType || budgetType === "NO_BUDGET")) || !teamMemberIds || briefHtml.length > 100_000 || assets.length > 30) {
      return NextResponse.json({ error: "Check the project name, client, dates, team, and project details." }, { status: 400 });
    }
    if (status === "COMPLETED" && !completionDate) return NextResponse.json({ error: "Add the completion date for a completed project." }, { status: 400 });
    if (completionDate && completionDate < startDate) return NextResponse.json({ error: "The completion date cannot be earlier than the start date." }, { status: 400 });
    const effectiveBudgetType = internal ? "NO_BUDGET" : budgetType!;
    const amount = internal ? null : Number(budget);
    if (!internal && (!Number.isFinite(amount) || amount! <= 0 || !currency)) return NextResponse.json({ error: "Enter a valid budget amount and currency." }, { status: 400 });
    if (!internal && terms.success && !validProjectBilling(terms.data, amount, effectiveBudgetType)) return NextResponse.json({ error: "Check the billing type, rates, advance and milestones." }, { status: 400 });

    const prisma = getPrismaClient();
    const record = await prisma.$transaction(async (transaction) => {
      const team = await transaction.user.findMany({ where: { id: { in: teamMemberIds }, role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] }, status: "ACTIVE" }, select: { id: true } });
      if (team.length !== teamMemberIds.length) throw new Error("One or more selected team members are unavailable.");
      let client = internal ? await getInternalProjectAccount(transaction) : await transaction.clientProfile.findUnique({ where: { email: clientEmail }, select: { id: true } });
      if (!client) client = await transaction.clientProfile.create({ data: { fullName: clientName, email: clientEmail }, select: { id: true } });
      const service = serviceType ? await transaction.service.findFirst({ where: { title: serviceType }, select: { id: true } }) : null;
      return transaction.project.create({
        data: {
          clientId: client.id,
          serviceId: service?.id ?? null,
          createdById: user.id,
          name,
          serviceTypeSnapshot: serviceType || null,
          status: status as "PLANNING" | "IN_PROGRESS" | "REVISIONS" | "ON_HOLD" | "COMPLETED" | "CANCELLED",
          budgetType: effectiveBudgetType,
          ...(internal ? { billingTerms: { billingType: "NONE", schedule: "CUSTOM" } } : terms.success ? { billingTerms: terms.data } : {}),
          budgetAmount: amount === null ? null : amount,
          currency: internal ? null : currency as "USD" | "EUR" | "GBP" | "BDT" | "AED" | null,
          startDate,
          completionDate,
          completedAt: status === "COMPLETED" ? new Date() : null,
          gitRepoUrl: gitRepoUrl || null,
          briefHtml: briefHtml || null,
          assets: assets.length ? assets : undefined,
          teamMemberIds,
          assignments: { create: teamMemberIds.map((userId) => ({ user: { connect: { id: userId } }, assignedBy: { connect: { id: user.id } } })) },
        },
        select: { id: true, projectNumber: true, name: true },
      });
    });
    return NextResponse.json({ project: record }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create this project in the database.";
    console.error("[projects] Could not create project:", error);
    return NextResponse.json({ error: message.includes("selected team members") ? message : "Could not create this project in the database." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit this project." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can edit a project." }, { status: 403 });

    const body = await request.json() as Record<string, unknown>;
    const workType = body.workType ?? "CLIENT";
    if (workType !== "CLIENT" && workType !== "INTERNAL") return NextResponse.json({ error: "Choose a valid project type." }, { status: 400 });
    const internal = workType === "INTERNAL";
    const terms = billingTermsSchema.safeParse(body.billingTerms);
    if (body.billingTerms != null && !terms.success) return NextResponse.json({ error: "Check billing terms." }, { status: 400 });
    const id = typeof body.id === "string" ? body.id : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const clientName = typeof body.clientName === "string" ? body.clientName.trim() : "";
    const clientEmail = typeof body.clientEmail === "string" ? body.clientEmail.trim().toLowerCase() : "";
    const serviceType = typeof body.serviceType === "string" ? body.serviceType.trim() : "";
    const startDate = dateOnly(body.startDate);
    const completionDate = body.completionDate ? dateOnly(body.completionDate) : null;
    const status = typeof body.status === "string" && body.status in statuses ? statuses[body.status as keyof typeof statuses] : null;
    const budgetType = typeof body.budgetType === "string" && body.budgetType in budgetTypes ? budgetTypes[body.budgetType as keyof typeof budgetTypes] : null;
    const teamMemberIds = Array.isArray(body.teamMemberIds) && body.teamMemberIds.every((memberId): memberId is string => typeof memberId === "string" && isUuid(memberId)) ? [...new Set(body.teamMemberIds)] : null;
    const budget = typeof body.budget === "string" || typeof body.budget === "number" ? String(body.budget).trim() : "";
    const currency = typeof body.currency === "string" && currencies.includes(body.currency as typeof currencies[number]) ? body.currency : null;
    const briefHtml = typeof body.briefHtml === "string" ? body.briefHtml : "";
    const gitRepoUrl = typeof body.gitRepoUrl === "string" ? body.gitRepoUrl.trim() : "";
    const assets = Array.isArray(body.assets) ? body.assets.filter((asset): asset is { label: string; url: string } => Boolean(asset && typeof asset === "object" && typeof (asset as { label?: unknown }).label === "string" && typeof (asset as { url?: unknown }).url === "string" && (asset as { label: string }).label.trim() && (asset as { url: string }).url.trim())).map((asset) => ({ label: asset.label.trim().slice(0, 120), url: asset.url.trim().slice(0, 2048) })) : [];

    if (!isUuid(id) || !name || name.length > 180 || (!internal && (!clientName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) || clientEmail === INTERNAL_PROJECT_EMAIL)) || !startDate || Number.isNaN(startDate.getTime()) || (Boolean(body.completionDate) && (!completionDate || Number.isNaN(completionDate.getTime()))) || !status || (!internal && (!budgetType || budgetType === "NO_BUDGET")) || !teamMemberIds || briefHtml.length > 100_000 || assets.length > 30) {
      return NextResponse.json({ error: "Check the project name, client, dates, team, and project details." }, { status: 400 });
    }
    if (status === "COMPLETED" && !completionDate) return NextResponse.json({ error: "Add the completion date for a completed project." }, { status: 400 });
    if (completionDate && completionDate < startDate) return NextResponse.json({ error: "The completion date cannot be earlier than the start date." }, { status: 400 });
    const effectiveBudgetType = internal ? "NO_BUDGET" : budgetType!;
    const amount = internal ? null : Number(budget);
    if (!internal && (!Number.isFinite(amount) || amount! <= 0 || !currency)) return NextResponse.json({ error: "Enter a valid budget amount and currency." }, { status: 400 });
    if (!internal && terms.success && !validProjectBilling(terms.data, amount, effectiveBudgetType)) return NextResponse.json({ error: "Check the billing type, rates, advance and milestones." }, { status: 400 });

    const prisma = getPrismaClient();
    const updated = await prisma.$transaction(async (transaction) => {
      const current = await transaction.project.findUnique({ where: { id }, select: { id: true, status: true, completedAt: true, revisionRequestedAt: true } });
      if (!current) throw new Error("PROJECT_NOT_FOUND"); if (current.status === "IN_REVIEW" && (current.revisionRequestedAt || status !== "PLANNING" || !teamMemberIds.length)) throw new Error("REVIEW_REQUIRED");
      const team = await transaction.user.findMany({ where: { id: { in: teamMemberIds }, role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] }, status: "ACTIVE" }, select: { id: true } });
      if (team.length !== teamMemberIds.length) throw new Error("TEAM_MEMBERS_UNAVAILABLE");
      let client = internal ? await getInternalProjectAccount(transaction) : await transaction.clientProfile.findUnique({ where: { email: clientEmail }, select: { id: true } });
      if (!client) client = await transaction.clientProfile.create({ data: { fullName: clientName, email: clientEmail }, select: { id: true } });
      const service = serviceType ? await transaction.service.findFirst({ where: { title: serviceType }, select: { id: true } }) : null;
      const now = new Date();
      const activeAssignments = await transaction.projectAssignment.findMany({ where: { projectId: id, endedAt: null }, select: { id: true, userId: true } });
      const selectedIds = new Set(teamMemberIds);
      const activeIds = new Set(activeAssignments.map((assignment) => assignment.userId));
      const removed = activeAssignments.filter((assignment) => !selectedIds.has(assignment.userId));
      if (removed.length) await transaction.projectAssignment.updateMany({ where: { id: { in: removed.map((assignment) => assignment.id) }, endedAt: null }, data: { endedAt: now, endedById: user.id, removalReason: "Removed during project edit" } });
      const addedIds = teamMemberIds.filter((memberId) => !activeIds.has(memberId));
      if (addedIds.length) await transaction.projectAssignment.createMany({ data: addedIds.map((memberId) => ({ projectId: id, userId: memberId, assignedById: user.id, assignedAt: now })) });
      const completedAt = status === "COMPLETED" ? current.completedAt ?? now : null;
      return transaction.project.update({
        where: { id },
        data: {
          clientId: client.id,
          serviceId: service?.id ?? null,
          name,
          serviceTypeSnapshot: serviceType || null,
          status: status as "PLANNING" | "IN_PROGRESS" | "REVISIONS" | "ON_HOLD" | "COMPLETED" | "CANCELLED",
          budgetType: effectiveBudgetType,
          ...(internal ? { billingTerms: { billingType: "NONE", schedule: "CUSTOM" } } : terms.success ? { billingTerms: terms.data } : {}),
          budgetAmount: amount === null ? null : amount,
          currency: internal ? null : currency as "USD" | "EUR" | "GBP" | "BDT" | "AED" | null,
          startDate,
          completionDate,
          completedAt,
          gitRepoUrl: gitRepoUrl || null,
          briefHtml: briefHtml || null,
          assets: assets.length ? assets : [],
          teamMemberIds,
        },
        select: { id: true, projectNumber: true, name: true },
      });
    });
    return NextResponse.json({ project: updated }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "PROJECT_NOT_FOUND") return NextResponse.json({ error: "This project could not be found." }, { status: 404 });
    const message = error instanceof Error ? error.message : "Could not update this project in the database.";
    console.error("[projects] Could not update project:", error);
    return NextResponse.json({ error: message === "REVIEW_REQUIRED" ? "Approve the request as Planning and assign at least one team member." : message === "TEAM_MEMBERS_UNAVAILABLE" ? "One or more selected team members are unavailable." : "Could not update this project in the database." }, { status: 503 });
  }
}
