import { hasContactDuplicate } from "@/features/leads/duplicates";
import { billingTermsSchema } from "@/features/billing/types";
import { NextResponse } from "next/server";
import sanitizeHtml from "sanitize-html";
import { clearPendingOpportunityFollowUps, processDueReopens } from "@/features/opportunities/lifecycle";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import type { WorkspaceModule, WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { makeProjectSlug, makeTaskSlug } from "@/features/projects/project-routing";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";

type RouteContext = { params: Promise<{ module: string }> };
const supportedModules: WorkspaceModule[] = ["projects", "tasks", "todo", "leads", "opportunities", "invoices"];
const EMPTY_ID = "00000000-0000-4000-8000-000000000000";
const titleCase = (value: string) => value.toLowerCase().split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
const dateValue = (value: Date | null | undefined) => value ? value.toISOString().slice(0, 10) : "";

function projectRecord(project: { id: string; projectNumber: number; clientId: string; name: string; status: string; budgetType: string; budgetAmount: { toString(): string } | null; currency: string | null; startDate: Date | null; completionDate: Date | null; completedAt: Date | null; updatedAt: Date; serviceTypeSnapshot: string | null; gitRepoUrl: string | null; briefHtml: string | null; teamMemberIds: string[]; assignments: { userId: string; endedAt: Date | null }[]; assets: unknown; createdAt: Date; client: { fullName: string; email: string | null; companyName: string | null; registrationStatus: string }; service: { title: string } | null; team: { id: string; name: string | null; email: string | null; title: string | null; role: string }[] }, allowAdminLinks: boolean, allowBudget: boolean): WorkspaceRecord {
  const currentMemberIds = project.assignments.length ? [...new Set(project.assignments.filter((assignment) => !assignment.endedAt).map((assignment) => assignment.userId))] : project.teamMemberIds;
  const team = project.team.filter((member) => member.email);
  const assetList = Array.isArray(project.assets) ? project.assets as { label?: string; url?: string }[] : [];
  return {
    id: project.id, title: project.name, status: project.status === "IN_PROGRESS" ? "In progress" : titleCase(project.status), createdAt: project.createdAt.toISOString(),
    data: { projectNumber: String(project.projectNumber), projectSlug: makeProjectSlug(project.name, project.projectNumber, project.id), workType: project.budgetType === "NO_BUDGET" ? "INTERNAL" : "CLIENT", clientId: allowAdminLinks && project.budgetType !== "NO_BUDGET" ? project.clientId : "", clientName: project.budgetType === "NO_BUDGET" ? "" : project.client.fullName, clientEmail: project.budgetType === "NO_BUDGET" ? "" : project.client.email ?? "", clientRegistrationStatus: project.client.registrationStatus === "REGISTERED" ? "Registered" : project.client.registrationStatus === "INVITED" ? "Invitation pending" : "Not registered", serviceType: project.service?.title ?? project.serviceTypeSnapshot ?? "", status: project.status === "IN_PROGRESS" ? "In progress" : titleCase(project.status), budgetType: allowBudget ? (project.budgetType === "FIXED_PRICE" ? "Fixed price" : titleCase(project.budgetType)) : "", budget: allowBudget ? project.budgetAmount?.toString() ?? "" : "", currency: allowBudget ? project.currency ?? "" : "", startDate: dateValue(project.startDate), completionDate: dateValue(project.completionDate), completedAt: project.completedAt?.toISOString() ?? (project.status === "COMPLETED" ? project.updatedAt.toISOString() : ""), githubUrl: project.gitRepoUrl ?? "", description: project.briefHtml ?? "", teamMemberIds: allowAdminLinks ? JSON.stringify(currentMemberIds) : "[]", teamMemberNames: team.map((member) => member.name).join(", "), teamMembers: JSON.stringify(team.map((member) => ({ id: allowAdminLinks ? member.id : "", name: member.name ?? "Team member", title: member.title ?? "", role: titleCase(member.role) }))), teamEmails: team.map((member) => member.email).join(", "), teamEmployeeEmails: team.map((member) => member.email).join(", "), assets: JSON.stringify(assetList) },
  };
}

type ProfiledUser = { email: string | null; adminProfile: { name: string | null } | null; employeeProfile: { name: string | null } | null; salespersonProfile: { name: string | null } | null; clientProfile: { fullName: string } | null };
const userName = (user: ProfiledUser | null | undefined) => user?.adminProfile?.name ?? user?.employeeProfile?.name ?? user?.salespersonProfile?.name ?? user?.clientProfile?.fullName ?? user?.email ?? "";
const profileNameSelect = { email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } }, clientProfile: { select: { fullName: true } } } as const;

function taskRecord(task: { id: string; title: string; status: string; priority: string; descriptionHtml: string | null; labels: string[]; projectTaskNumber: number | null; duplicateOfTaskId: string | null; createdAt: Date; createdBy?: { email: string | null } | null; project: { id: string; projectNumber: number; name: string; client: { email: string | null } } | null; assigneeUser: ProfiledUser | null; assigneeClient: { email: string | null; fullName: string } | null; assignments?: { user: ProfiledUser }[] }): WorkspaceRecord {
  const status = task.status === "IN_PROGRESS" ? "In Progress" : task.status === "IN_REVIEW" ? "In Review" : titleCase(task.status);
  const assignee = task.assigneeUser ?? task.assigneeClient;
  const assignedUsers = task.assignments?.map((assignment) => assignment.user) ?? [];
  const projectSlug = task.project ? makeProjectSlug(task.project.name, task.project.projectNumber, task.project.id) : "";
  return { id: task.id, title: task.title, status, createdAt: task.createdAt.toISOString(), data: { status, priority: titleCase(task.priority), description: task.descriptionHtml ?? "", labels: JSON.stringify(task.labels), projectId: task.project?.id ?? "", projectNumber: task.project ? String(task.project.projectNumber) : "", projectSlug, taskSlug: task.project ? makeTaskSlug(task.title, task.projectTaskNumber, task.id) : "", projectName: task.project?.name ?? "", project: task.project?.name ?? "", projectTaskNumber: task.projectTaskNumber?.toString() ?? "", duplicateOfTaskId: task.duplicateOfTaskId ?? "", clientEmail: task.project?.client.email ?? "", createdByEmail: task.createdBy?.email ?? "", assigneeName: assignedUsers.map(userName).filter(Boolean).join(", ") || task.assigneeClient?.fullName || userName(task.assigneeUser), assigneeEmail: assignedUsers.map((member) => member.email).filter(Boolean).join(", ") || (assignee?.email ?? ""), assigneeType: task.assigneeClient ? "Client" : "Employee", taskScope: task.project ? "Project-based" : "Individual" } };
}

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Please sign in to view workspace records." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const { module } = await context.params;
    if (!supportedModules.includes(module as WorkspaceModule)) return extensionCorsJson(request, { error: "This workspace list is not available." }, { status: 404 });
    if (module === "invoices") return extensionCorsJson(request, { error: "Use the admin billing workspace." }, { status: 403 });
    if (module === "opportunities" && user.role !== "ADMIN" && user.role !== "SALESPERSON") return extensionCorsJson(request, { error: "Access denied." }, { status: 403 });
    if (module === "opportunities") await processDueReopens(user.role === "ADMIN" ? undefined : user.id);
    const prisma = getPrismaClient();
    let records: WorkspaceRecord[] = [];

    if (module === "projects") {
      const clientProfile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
      const forExtension = new URL(request.url).searchParams.get("forExtension") === "true";
      const assignedToAdmin = { OR: [{ assignments: { some: { userId: user.id, endedAt: null } } }, { AND: [{ teamMemberIds: { has: user.id } }, { assignments: { none: {} } }] }] };
      const scope = new URL(request.url).searchParams.get("scope");
      const assigned = assignedToAdmin;
      const won = { OR: [{ opportunity: { is: { ownerId: user.id, stage: "CLOSED_WON" as const } } }, { opportunity: { is: { stage: "CLOSED_WON" as const, lead: { is: { ownerId: user.id } } } } }, { opportunity: null, client: { leadsConverted: { some: { ownerId: user.id } } } }] };
      const where = user.role === "ADMIN" ? scope === "won" ? won : forExtension ? assigned : {} : user.role === "CLIENT" ? { clientId: clientProfile?.id ?? EMPTY_ID } : user.role === "SALESPERSON" && scope === "won" ? won : assigned;
      const projects = await prisma.project.findMany({ where, include: { client: { select: { fullName: true, email: true, companyName: true, registrationStatus: true } }, service: { select: { title: true } }, assignments: { select: { userId: true, endedAt: true } } }, orderBy: { updatedAt: "desc" } });
      const memberIds = [...new Set(projects.flatMap((project) => project.assignments.length ? project.assignments.filter((assignment) => !assignment.endedAt).map((assignment) => assignment.userId) : project.teamMemberIds))];
      const members = memberIds.length ? await prisma.user.findMany({ where: { id: { in: memberIds } }, select: { id: true, email: true, role: true, adminProfile: { select: { name: true, title: true } }, employeeProfile: { select: { name: true, title: true } }, salespersonProfile: { select: { name: true, title: true } } } }) : [];
      const memberById = new Map(members.map((member) => [member.id, { id: member.id, email: member.email, role: member.role, name: member.adminProfile?.name ?? member.employeeProfile?.name ?? member.salespersonProfile?.name ?? null, title: member.adminProfile?.title ?? member.employeeProfile?.title ?? member.salespersonProfile?.title ?? null }]));
      records = projects.map((project) => {
        const currentMemberIds = project.assignments.length ? [...new Set(project.assignments.filter((assignment) => !assignment.endedAt).map((assignment) => assignment.userId))] : project.teamMemberIds;
        const record = projectRecord({ ...project, team: currentMemberIds.flatMap((id) => { const member = memberById.get(id); return member ? [member] : []; }) }, user.role === "ADMIN", user.role === "ADMIN" || user.role === "CLIENT");
        const terms = billingTermsSchema.safeParse(project.billingTerms);
        if ((user.role === "ADMIN" || user.role === "CLIENT") && terms.success) {
          if (terms.data.billingType) record.data.billingType = terms.data.billingType;
          record.data.billingTerms = JSON.stringify(terms.data);
        }
        record.data.canWork = String(user.role === "ADMIN" || currentMemberIds.includes(user.id)); return record;
      });
    } else if (module === "tasks") {
      const clientProfile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
      const personal = new URL(request.url).searchParams.get("personal") === "1";
      const where = personal ? { OR: [{ assigneeUserId: user.id }, { assignments: { some: { userId: user.id } } }] } : user.role === "ADMIN" ? {} : user.role === "CLIENT" ? { OR: [{ assigneeClientId: clientProfile?.id ?? EMPTY_ID }, { project: { clientId: clientProfile?.id ?? EMPTY_ID } }] } : user.role === "EMPLOYEE" || user.role === "SALESPERSON" ? { OR: [{ assigneeUserId: user.id }, { assignments: { some: { userId: user.id } } }] } : { createdById: user.id };
      const tasks = await prisma.task.findMany({ where, include: { createdBy: { select: { email: true } }, project: { select: { id: true, projectNumber: true, name: true, client: { select: { email: true } } } }, assigneeUser: { select: profileNameSelect }, assigneeClient: { select: { email: true, fullName: true } }, assignments: { include: { user: { select: profileNameSelect } } } }, orderBy: { createdAt: "desc" } });
      records = tasks.map(taskRecord);
    } else if (module === "todo") {
      const todos = await prisma.todo.findMany({ where: { ownerId: user.id }, orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }] });
      records = todos.map((todo) => ({ id: todo.id, title: todo.title, status: titleCase(todo.status), createdAt: todo.createdAt.toISOString(), ownerEmail: user.email ?? undefined, data: { status: titleCase(todo.status), priority: titleCase(todo.priority), dueDate: dateValue(todo.dueDate), dueAt: todo.dueDate ? "pick-date" : "none", reminder: todo.reminderAt?.toISOString() ?? "", remindMe: todo.reminderAt ? "pick-date-time" : "none", repeat: "none", notes: todo.notes ?? "" } }));
    } else if (module === "leads") {
      const leads = await prisma.lead.findMany({ where: { convertedClientId: null, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, include: { owner: { select: profileNameSelect } }, orderBy: { createdAt: "desc" } });
      records = leads.map((lead) => ({ id: lead.id, title: lead.contactName, status: titleCase(lead.status), createdAt: lead.createdAt.toISOString(), ownerEmail: lead.owner.email ?? undefined, data: { status: titleCase(lead.status), company: lead.companyName ?? "", email: lead.email ?? "", phone: lead.phone ?? "", location: lead.location ?? "", source: lead.source ?? "", notes: lead.notesHtml ?? "", owner: userName(lead.owner) } }));
    } else if (module === "opportunities") {
      const opportunities = await prisma.opportunity.findMany({ where: user.role === "ADMIN" ? {} : { ownerId: user.id }, include: { lead: { select: { contactName: true, companyName: true, email: true, phone: true } }, client: { select: { fullName: true, companyName: true, email: true, phone: true } }, service: { select: { title: true } }, owner: { select: profileNameSelect } }, orderBy: { updatedAt: "desc" } });
      records = opportunities.map((item) => {
        const contactName = item.client?.fullName ?? item.lead?.contactName ?? item.contactNameSnapshot ?? "Opportunity";
        return { id: item.id, title: contactName, status: titleCase(item.stage), createdAt: item.createdAt.toISOString(), ownerEmail: item.owner.email ?? undefined, data: { status: titleCase(item.stage), leadContactName: item.lead?.contactName ?? "", client: contactName, company: item.client?.companyName ?? item.lead?.companyName ?? item.companySnapshot ?? "", clientEmail: item.client?.email ?? item.lead?.email ?? item.contactEmailSnapshot ?? "", clientPhone: item.client?.phone ?? item.lead?.phone ?? item.contactPhoneSnapshot ?? "", serviceType: item.service?.title ?? item.serviceTypeSnapshot ?? "", currency: item.currency, estimatedValue: item.estimatedValue.toString(), notes: item.notesHtml ?? "", owner: userName(item.owner) } };
      });
    }

    return extensionCorsJson(request, { records, ...(module === "todo" ? { viewerEmail: user.email } : {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[workspace-records] Could not load database records:", error);
    return extensionCorsJson(request, { error: "Could not load records from the database. Check the database connection and run the seed command if this is a new test database." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

const taskLabels = ["Accessibility", "Bugs", "Documentation", "Duplicate", "Enhancement", "Help wanted", "Invalid", "Question", "wontfix"];
const taskPriorities = { Low: "LOW", Normal: "NORMAL", High: "HIGH", Urgent: "URGENT" } as const;

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to remove this todo." }, { status: 401 });
    const { module } = await context.params;
    if (module === "leads") {
      if (user.role !== "ADMIN" && user.role !== "SALESPERSON") return NextResponse.json({ error: "You cannot remove leads." }, { status: 403 });
      const body = await request.json().catch(() => null) as { id?: unknown } | null;
      if (typeof body?.id !== "string" || !body.id) return NextResponse.json({ error: "A lead ID is required." }, { status: 400 });
      const prisma = getPrismaClient();
      const lead = await prisma.lead.findUnique({ where: { id: body.id }, select: { ownerId: true, _count: { select: { opportunities: true, followUps: true } } } });
      if (!lead || (user.role !== "ADMIN" && lead.ownerId !== user.id)) return NextResponse.json({ error: "Lead not found or access denied." }, { status: 404 });
      if (lead._count.opportunities || lead._count.followUps) return NextResponse.json({ error: "This lead has linked opportunities or follow-ups. Resolve those links before removing it." }, { status: 409 });
      await prisma.lead.delete({ where: { id: body.id } });
      return NextResponse.json({ ok: true });
    }
    if (module !== "todo") return NextResponse.json({ error: "This record cannot be removed here." }, { status: 404 });
    const body = await request.json().catch(() => null) as { id?: unknown } | null;
    if (typeof body?.id !== "string" || !body.id) return NextResponse.json({ error: "A todo ID is required." }, { status: 400 });
    const removed = await getPrismaClient().todo.deleteMany({ where: { id: body.id, ownerId: user.id } });
    if (!removed.count) return NextResponse.json({ error: "Todo not found in your personal list." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[workspace-records] Could not remove todo:", error);
    return NextResponse.json({ error: "Could not remove this todo. Please try again." }, { status: 503 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to create a task." }, { status: 401 });
    const { module } = await context.params;
    if (module === "leads") {
      if (user.role !== "ADMIN" && user.role !== "SALESPERSON") return NextResponse.json({ error: "You cannot create leads." }, { status: 403 });
      const body = await request.json() as { contactName?: unknown; companyName?: unknown; email?: unknown; phone?: unknown; location?: unknown; source?: unknown; notesHtml?: unknown };
      const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
      const contactName = clean(body.contactName), email = clean(body.email).toLowerCase(), phone = clean(body.phone), source = clean(body.source);
      if (!contactName || (!email && !phone) || !source || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return NextResponse.json({ error: "Add a contact name, valid email or phone, and source." }, { status: 400 });
      const lead = await getPrismaClient().$transaction(async (tx) => {
        if (await hasContactDuplicate(tx, email, phone)) return null;
        return tx.lead.create({ data: { ownerId: user.id, contactName, email: email || null, phone: phone || null, companyName: clean(body.companyName) || null, location: clean(body.location) || null, source, notesHtml: clean(body.notesHtml) || null }, select: { id: true } });
      });
      if (!lead) return NextResponse.json({ error: "A lead or client already uses this email or phone number." }, { status: 409 });
      return NextResponse.json({ id: lead.id }, { status: 201 });
    }
    if (module === "todo") {
      const body = await request.json() as { title?: unknown; priority?: unknown; dueDate?: unknown; reminder?: unknown; notes?: unknown };
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const priorities = { Low: "LOW", Normal: "NORMAL", High: "HIGH" } as const;
      const priority = typeof body.priority === "string" && body.priority in priorities ? priorities[body.priority as keyof typeof priorities] : null;
      const due = typeof body.dueDate === "string" ? body.dueDate : "";
      const reminder = typeof body.reminder === "string" ? body.reminder : "";
      const notes = typeof body.notes === "string" ? body.notes : "";
      const dueDate = due ? new Date(`${due}T00:00:00.000Z`) : null;
      const reminderAt = reminder ? new Date(reminder) : null;
      if (!title || title.length > 180 || !priority || (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || !dueDate || Number.isNaN(dueDate.getTime()))) || (reminderAt && Number.isNaN(reminderAt.getTime())) || notes.length > 20_000) {
        return NextResponse.json({ error: "Add a title and valid todo details." }, { status: 400 });
      }
      const todo = await getPrismaClient().todo.create({ data: { ownerId: user.id, title, priority, dueDate, reminderAt, notes: notes || null }, select: { id: true } });
      return NextResponse.json({ id: todo.id }, { status: 201 });
    }
    if (module !== "tasks") return NextResponse.json({ error: "Tasks are the only records that can be created here." }, { status: 404 });

    const body = await request.json() as { title?: unknown; descriptionHtml?: unknown; projectId?: unknown; assigneeEmails?: unknown; priority?: unknown; labels?: unknown };
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const descriptionHtml = typeof body.descriptionHtml === "string" ? body.descriptionHtml : "";
    const projectId = typeof body.projectId === "string" ? body.projectId : "";
    const requestedAssigneeEmails = Array.isArray(body.assigneeEmails) ? body.assigneeEmails.filter((email): email is string => typeof email === "string").map((email) => email.trim().toLowerCase()) : [];
    const priority = typeof body.priority === "string" && body.priority in taskPriorities ? taskPriorities[body.priority as keyof typeof taskPriorities] : "NORMAL";
    const labels = Array.isArray(body.labels) && body.labels.every((label): label is string => typeof label === "string" && taskLabels.includes(label)) ? [...new Set(body.labels)] : null;
    if (!title || !projectId || !labels) return NextResponse.json({ error: "Add a title, project, and valid labels." }, { status: 400 });

    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, clientId: true, teamMemberIds: true, assignments: { select: { userId: true, endedAt: true } } } });
    if (!project) return NextResponse.json({ error: "This project could not be found." }, { status: 404 });
    const clientProfile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
    if (user.role === "CLIENT" && clientProfile?.id !== project.clientId) return NextResponse.json({ error: "You can create tasks only for your projects." }, { status: 403 });
    if (user.role !== "ADMIN" && user.role !== "EMPLOYEE" && user.role !== "SALESPERSON" && user.role !== "CLIENT") return NextResponse.json({ error: "Your role cannot create project tasks." }, { status: 403 });

    const projectMemberIds = [...new Set(project.assignments.length ? project.assignments.filter((assignment) => !assignment.endedAt).map((assignment) => assignment.userId) : project.teamMemberIds)];
    const eligibleMembers = projectMemberIds.length ? await prisma.user.findMany({ where: { id: { in: projectMemberIds }, role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] }, status: "ACTIVE" }, select: { id: true, email: true } }) : [];
    const eligibleIds = eligibleMembers.map((member) => member.id);
    if (!eligibleIds.length) return NextResponse.json({ error: "Add an employee to this project before creating a task." }, { status: 409 });

    const isAssignedProjectMember = user.role === "EMPLOYEE" || user.role === "SALESPERSON";
    if (isAssignedProjectMember && !eligibleIds.includes(user.id)) return NextResponse.json({ error: "You can create tasks only in projects assigned to you." }, { status: 403 });
    const assignedIds = isAssignedProjectMember
      ? [user.id]
      : user.role === "CLIENT"
        ? eligibleIds
        : eligibleMembers.filter((member) => member.email && requestedAssigneeEmails.includes(member.email.toLowerCase())).map((member) => member.id);
    if (!assignedIds.length || assignedIds.some((id) => !eligibleIds.includes(id))) return NextResponse.json({ error: "Choose at least one employee assigned to this project." }, { status: 400 });

    const task = await prisma.$transaction(async (transaction) => {
      const sequence = await transaction.project.update({ where: { id: projectId }, data: { taskCounter: { increment: 1 } }, select: { taskCounter: true } });
      return transaction.task.create({
        data: { title, descriptionHtml: descriptionHtml || null, projectId, projectTaskNumber: sequence.taskCounter, createdById: user.id, assigneeUserId: assignedIds[0], priority: priority as "LOW" | "NORMAL" | "HIGH" | "URGENT", labels, assignments: { create: assignedIds.map((userId) => ({ userId })) } },
        include: { createdBy: { select: { email: true } }, project: { select: { id: true, projectNumber: true, name: true, client: { select: { email: true } } } }, assigneeUser: { select: profileNameSelect }, assigneeClient: { select: { email: true, fullName: true } }, assignments: { include: { user: { select: profileNameSelect } } } },
      });
    }, { maxWait: 15000, timeout: 30000 });
    return NextResponse.json({ record: taskRecord(task) }, { status: 201 });
  } catch (error) {
    console.error("[workspace-records] Could not create task:", error);
    return NextResponse.json({ error: "Could not create this task in the database." }, { status: 503 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to edit this task." }, { status: 401 });
    const { module } = await context.params;
    if (module === "todo") {
      const body = await request.json() as { id?: unknown; title?: unknown; priority?: unknown; dueDate?: unknown; reminder?: unknown; notes?: unknown };
      const id = typeof body.id === "string" ? body.id : "";
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const priorities = { Low: "LOW", Normal: "NORMAL", High: "HIGH" } as const;
      const priority = typeof body.priority === "string" && body.priority in priorities ? priorities[body.priority as keyof typeof priorities] : null;
      const dueDateText = typeof body.dueDate === "string" ? body.dueDate : "";
      const reminderText = typeof body.reminder === "string" ? body.reminder : "";
      const notes = typeof body.notes === "string" ? body.notes : "";
      const dueDateIsValid = !dueDateText || /^\d{4}-\d{2}-\d{2}$/.test(dueDateText) && !Number.isNaN(Date.parse(`${dueDateText}T00:00:00.000Z`));
      const reminderDate = reminderText ? new Date(reminderText) : null;
      if (!id || !title || !priority || !dueDateIsValid || reminderText && (!reminderDate || Number.isNaN(reminderDate.getTime())) || notes.length > 20_000) return NextResponse.json({ error: "Add a title and valid todo details." }, { status: 400 });
      const prisma = getPrismaClient();
      const currentTodo = await prisma.todo.findUnique({ where: { id }, select: { ownerId: true } });
      if (!currentTodo || currentTodo.ownerId !== user.id) return NextResponse.json({ error: "You do not have access to edit this todo." }, { status: 403 });
      const todo = await prisma.todo.update({ where: { id }, data: { title, priority: priority as "LOW" | "NORMAL" | "HIGH", dueDate: dueDateText ? new Date(`${dueDateText}T00:00:00.000Z`) : null, reminderAt: reminderDate, notes: notes || null } });
      const status = titleCase(todo.status);
      const record: WorkspaceRecord = { id: todo.id, title: todo.title, status, createdAt: todo.createdAt.toISOString(), ownerEmail: user.email ?? undefined, data: { status, priority: titleCase(todo.priority), dueDate: dateValue(todo.dueDate), dueAt: todo.dueDate ? "pick-date" : "none", reminder: todo.reminderAt?.toISOString() ?? "", remindMe: todo.reminderAt ? "pick-date-time" : "none", repeat: "none", notes: todo.notes ?? "" } };
      return NextResponse.json({ record });
    }
    if (module !== "tasks") return NextResponse.json({ error: "Only tasks can be edited here." }, { status: 404 });

    const body = await request.json() as { id?: unknown; title?: unknown; descriptionHtml?: unknown; assigneeEmails?: unknown; priority?: unknown; labels?: unknown; status?: unknown; duplicateOfTaskId?: unknown };
    const id = typeof body.id === "string" ? body.id : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const descriptionHtml = typeof body.descriptionHtml === "string" ? body.descriptionHtml : "";
    const requestedAssigneeEmails = Array.isArray(body.assigneeEmails) ? body.assigneeEmails.filter((email): email is string => typeof email === "string").map((email) => email.trim().toLowerCase()) : [];
    const priority = typeof body.priority === "string" && body.priority in taskPriorities ? taskPriorities[body.priority as keyof typeof taskPriorities] : null;
    const labels = Array.isArray(body.labels) && body.labels.every((label): label is string => typeof label === "string" && taskLabels.includes(label)) ? [...new Set(body.labels)] : null;
    const taskStatuses = { Backlog: "BACKLOG", Todo: "TODO", "In Progress": "IN_PROGRESS", "In Review": "IN_REVIEW", Done: "DONE", "Not Planned": "NOT_PLANNED", Duplicate: "DUPLICATE" } as const;
    const status = typeof body.status === "string" && body.status in taskStatuses ? taskStatuses[body.status as keyof typeof taskStatuses] : null;
    const duplicateOfTaskId = typeof body.duplicateOfTaskId === "string" ? body.duplicateOfTaskId : "";
    if (!id || !title || !priority || !labels || !status) return NextResponse.json({ error: "Add a title and choose valid task options." }, { status: 400 });
    if (status === "DUPLICATE" && !duplicateOfTaskId) return NextResponse.json({ error: "Select the task this issue duplicates." }, { status: 400 });

    const prisma = getPrismaClient();
    const current = await prisma.task.findUnique({ where: { id }, select: { projectId: true, createdById: true, assigneeUserId: true, assigneeClientId: true, assignments: { select: { userId: true } }, project: { select: { id: true, clientId: true, teamMemberIds: true, assignments: { select: { userId: true, endedAt: true } } } } } });
    if (!current?.project) return NextResponse.json({ error: "This project task could not be found." }, { status: 404 });

    const clientProfile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
    const permitted = user.role === "ADMIN"
      || ((user.role === "EMPLOYEE" || user.role === "SALESPERSON") && (current.assigneeUserId === user.id || current.assignments.some((assignment) => assignment.userId === user.id)))
      || Boolean(clientProfile && clientProfile.id === current.project.clientId && current.createdById === user.id);
    if (!permitted) return NextResponse.json({ error: "You do not have access to edit this task." }, { status: 403 });
    if (status === "DUPLICATE") {
      const duplicateTarget = await prisma.task.findUnique({ where: { id: duplicateOfTaskId }, select: { id: true, projectId: true } });
      if (!duplicateTarget || duplicateTarget.id === id || duplicateTarget.projectId !== current.project.id) return NextResponse.json({ error: "Choose another task from this project." }, { status: 400 });
    }

    const activeProjectMemberIds = [...new Set(current.project.assignments.length ? current.project.assignments.filter((assignment) => !assignment.endedAt).map((assignment) => assignment.userId) : current.project.teamMemberIds)];
    const projectMembers = activeProjectMemberIds.length ? await prisma.user.findMany({ where: { id: { in: activeProjectMemberIds }, role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] }, status: "ACTIVE" }, select: { id: true, email: true } }) : [];
    const eligibleIds = projectMembers.map((member) => member.id);
    const existingAssignedIds = [...new Set(current.assignments.map((assignment) => assignment.userId))];
    if (!existingAssignedIds.length && current.assigneeUserId) existingAssignedIds.push(current.assigneeUserId);
    const requestedAdminAssignees = projectMembers.filter((member) => member.email && requestedAssigneeEmails.includes(member.email.toLowerCase())).map((member) => member.id);
    const assignedIds = user.role === "ADMIN" ? requestedAdminAssignees : existingAssignedIds;
    if (!assignedIds.length) return NextResponse.json({ error: "This task needs at least one project member assigned." }, { status: 409 });
    if (user.role === "ADMIN" && (assignedIds.length !== new Set(requestedAssigneeEmails).size || assignedIds.some((memberId) => !eligibleIds.includes(memberId)))) return NextResponse.json({ error: "Choose only active members assigned to this project." }, { status: 400 });

    const task = await prisma.task.update({
      where: { id },
      data: {
        title,
        descriptionHtml: descriptionHtml || null,
        priority: priority as "LOW" | "NORMAL" | "HIGH" | "URGENT",
        labels,
        status: status as "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "NOT_PLANNED" | "DUPLICATE",
        duplicateOfTaskId: status === "DUPLICATE" ? duplicateOfTaskId : null,
        ...(user.role === "ADMIN" ? { assigneeUserId: assignedIds[0], assignments: { deleteMany: {}, create: assignedIds.map((userId) => ({ userId })) } } : {}),
      },
      include: { createdBy: { select: { email: true } }, project: { select: { id: true, projectNumber: true, name: true, client: { select: { email: true } } } }, assigneeUser: { select: profileNameSelect }, assigneeClient: { select: { email: true, fullName: true } }, assignments: { include: { user: { select: profileNameSelect } } } },
    });
    return NextResponse.json({ record: taskRecord(task) });
  } catch (error) {
    console.error("[workspace-records] Could not update task:", error);
    return NextResponse.json({ error: "Could not save changes to this task." }, { status: 503 });
  }
}

const statusValues: Record<string, Record<string, string>> = {
  projects: { Planning: "PLANNING", "In progress": "IN_PROGRESS", Revisions: "REVISIONS", "On hold": "ON_HOLD", Completed: "COMPLETED", Cancelled: "CANCELLED" },
  tasks: { Backlog: "BACKLOG", Todo: "TODO", "In Progress": "IN_PROGRESS", "In Review": "IN_REVIEW", Done: "DONE", "Not Planned": "NOT_PLANNED", Duplicate: "DUPLICATE" },
  todo: { Open: "OPEN", Done: "DONE" },
  leads: { New: "NEW", Contacted: "CONTACTED", Qualified: "QUALIFIED", Unqualified: "UNQUALIFIED", Converted: "CONVERTED" },
  opportunities: { Discovery: "DISCOVERY", "Proposal Sent": "PROPOSAL_SENT", Negotiation: "NEGOTIATION", "Closed Won": "CLOSED_WON", "Closed Lost": "CLOSED_LOST" },
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to update a record." }, { status: 401 });
    const { module } = await context.params;
    if (module === "opportunities" && user.role !== "ADMIN" && user.role !== "SALESPERSON") return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const body = await request.json() as { action?: unknown; id?: unknown; status?: unknown; priority?: unknown; note?: unknown; contactName?: unknown; companyName?: unknown; email?: unknown; phone?: unknown; location?: unknown; source?: unknown; notesHtml?: unknown };
    const id = typeof body.id === "string" ? body.id : "";
    if (module === "tasks" && body.action === "inline") {
      const nextStatus = typeof body.status === "string" && Object.hasOwn(statusValues.tasks, body.status) ? statusValues.tasks[body.status] : undefined;
      const nextPriority = typeof body.priority === "string" && Object.hasOwn(taskPriorities, body.priority) ? taskPriorities[body.priority as keyof typeof taskPriorities] : undefined;
      if (!id || (body.status !== undefined && (!nextStatus || nextStatus === "DUPLICATE")) || (body.priority !== undefined && !nextPriority) || (!nextStatus && !nextPriority)) {
        return NextResponse.json({ error: "Choose a valid status or priority. Duplicate tasks require the edit page." }, { status: 400 });
      }
      const prisma = getPrismaClient();
      const task = await prisma.task.findUnique({ where: { id }, select: { createdById: true, assigneeUserId: true, assignments: { select: { userId: true } }, project: { select: { clientId: true } } } });
      if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
      const profile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
      const permitted = user.role === "ADMIN" || ((user.role === "EMPLOYEE" || user.role === "SALESPERSON") && (task.assigneeUserId === user.id || task.assignments.some((assignment) => assignment.userId === user.id))) || Boolean(profile && task.project?.clientId === profile.id && task.createdById === user.id);
      if (!permitted) return NextResponse.json({ error: "You do not have access to update this task." }, { status: 403 });
      await prisma.task.update({ where: { id }, data: {
        ...(nextStatus ? { status: nextStatus as "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "NOT_PLANNED", duplicateOfTaskId: null } : {}),
        ...(nextPriority ? { priority: nextPriority as "LOW" | "NORMAL" | "HIGH" | "URGENT" } : {}),
      } });
      return NextResponse.json({ ok: true });
    }
    if (module === "leads" && body.action === "edit") {
      const contactName = typeof body.contactName === "string" ? body.contactName.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      if (!id || !contactName || (!email && !phone)) return NextResponse.json({ error: "Add a contact name and at least an email or phone number." }, { status: 400 });
      const prisma = getPrismaClient();
      const lead = await prisma.lead.findUnique({ where: { id }, select: { ownerId: true } });
      if (!lead) return NextResponse.json({ error: "This lead could not be found." }, { status: 404 });
      if (user.role !== "ADMIN" && lead.ownerId !== user.id) return NextResponse.json({ error: "You do not have access to edit this lead." }, { status: 403 });
      const updated = await prisma.$transaction(async (tx) => {
      if (await hasContactDuplicate(tx, email, phone, id)) return false;
      await tx.lead.update({ where: { id }, data: {
        contactName,
        companyName: typeof body.companyName === "string" && body.companyName.trim() ? body.companyName.trim() : null,
        email: email || null,
        phone: phone || null,
        location: typeof body.location === "string" && body.location.trim() ? body.location.trim() : null,
        source: typeof body.source === "string" && body.source.trim() ? body.source.trim() : null,
        notesHtml: typeof body.notesHtml === "string" ? body.notesHtml : null,
      } });
      return true;
      });
      if (!updated) return NextResponse.json({ error: "A lead or client already uses this email or phone number." }, { status: 409 });
      return NextResponse.json({ ok: true });
    }
    const status = typeof body.status === "string" ? statusValues[module]?.[body.status] : undefined;
    if (!supportedModules.includes(module as WorkspaceModule) || !id || !status) return NextResponse.json({ error: "Choose a valid record and status." }, { status: 400 });
    const prisma = getPrismaClient();

    if (module === "projects") {
      if (user.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can change project status." }, { status: 403 });
      const current = await prisma.project.findUnique({ where: { id }, select: { status: true, completedAt: true } });
      if (!current) return NextResponse.json({ error: "This project could not be found." }, { status: 404 }); if (current.status === "IN_REVIEW") return NextResponse.json({ error: "Review and approve this project with its team and dates first." }, { status: 409 });
      const nextStatus = status as "PLANNING" | "IN_PROGRESS" | "REVISIONS" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
      const completedAt = nextStatus === "COMPLETED" ? current.status === "COMPLETED" ? current.completedAt ?? new Date() : new Date() : null;
      await prisma.project.update({ where: { id }, data: { status: nextStatus, completedAt } });
    } else if (module === "tasks") {
      const task = await prisma.task.findUnique({ where: { id }, select: { status: true, createdById: true, assigneeUserId: true, assigneeClientId: true, assignments: { select: { userId: true } }, project: { select: { clientId: true } } } });
      const profile = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
      const permitted = user.role === "ADMIN" || ((user.role === "EMPLOYEE" || user.role === "SALESPERSON") && (task?.assigneeUserId === user.id || task?.assignments.some((assignment) => assignment.userId === user.id))) || Boolean(profile && task?.project?.clientId === profile.id && task?.createdById === user.id);
      if (!task || !permitted) return NextResponse.json({ error: "You do not have access to update this task." }, { status: 403 });
      if (status !== "TODO" || task.status !== "BACKLOG") return NextResponse.json({ error: "Change task status from the task edit page." }, { status: 409 });
      await prisma.task.update({ where: { id }, data: { status: status as "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "NOT_PLANNED" | "DUPLICATE" } });
    } else if (module === "todo") {
      const todo = await prisma.todo.findUnique({ where: { id }, select: { ownerId: true } });
      if (!todo || todo.ownerId !== user.id) return NextResponse.json({ error: "You do not have access to update this todo." }, { status: 403 });
      await prisma.todo.update({ where: { id }, data: { status: status as "OPEN" | "DONE" } });
    } else if (module === "leads") {
      const lead = await prisma.lead.findUnique({ where: { id }, select: { ownerId: true } });
      if (!lead || (user.role !== "ADMIN" && lead.ownerId !== user.id)) return NextResponse.json({ error: "You do not have access to update this lead." }, { status: 403 });
      await prisma.lead.update({ where: { id }, data: { status: status as "NEW" | "CONTACTED" | "QUALIFIED" | "UNQUALIFIED" | "CONVERTED" } });
    } else if (module === "opportunities") {
      const opportunity = await prisma.opportunity.findUnique({ where: { id }, include: { lead: true, client: true } });
      if (!opportunity || (user.role !== "ADMIN" && opportunity.ownerId !== user.id)) return NextResponse.json({ error: "You do not have access to update this opportunity." }, { status: 403 });
      const nextStage = status as "DISCOVERY" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";
      if (nextStage === "CLOSED_WON") return NextResponse.json({ error: "Submit a project request with a deal note to mark this opportunity won." }, { status: 409 });
      if (opportunity.stage === "CLOSED_WON") return NextResponse.json({ error: "A won opportunity cannot be reopened here." }, { status: 409 });
      if (opportunity.stage === "CLOSED_LOST") return NextResponse.json({ error: "Use the reopen action to schedule new follow-ups." }, { status: 409 });
      const note = typeof body.note === "string" ? body.note.trim() : "";
      if (!note || note.length > 5000) return NextResponse.json({ error: "Add a status note." }, { status: 400 });
      const safe = sanitizeHtml(note, { allowedTags: [], allowedAttributes: {} });
      await prisma.$transaction(async (tx) => {
        await tx.opportunity.update({ where: { id }, data: { stage: nextStage, notesHtml: [opportunity.notesHtml, "<p>" + status + ": " + safe + "</p>"].filter(Boolean).join("") } });
        if (nextStage === "CLOSED_LOST") await clearPendingOpportunityFollowUps(tx, id);
      });
    } else {
      return NextResponse.json({ error: "This record cannot be updated here." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[workspace-records] Could not update database record:", error);
    return NextResponse.json({ error: "Could not update this record in the database." }, { status: 503 });
  }
}
