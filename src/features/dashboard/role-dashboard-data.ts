import { getPrismaClient } from "@/lib/database/prisma";
import type { AuthUser } from "@/features/authentication/server-session";
import type { Prisma } from "@/generated/prisma/client";

export type DashboardMetric = { label: string; value: string; detail: string; href: string };
export type DashboardItem = { id: string; title: string; detail: string; status: string; href: string };
export type DashboardData = {
  metrics: DashboardMetric[];
  queueTitle: string; queueDescription: string; queueHref: string; queue: DashboardItem[];
  sideTitle: string; sideHref: string; side: DashboardItem[];
};

function dayBounds() {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => date.find(p => p.type === type)?.value ?? "";
  const start = new Date(`${part("year")}-${part("month")}-${part("day")}T00:00:00+06:00`);
  return { start, end: new Date(start.getTime() + 86400000) };
}
const label = (value: string) => value.toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
const dateLabel = (value: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short" }).format(value);
const hours = (seconds: number) => `${Math.floor(seconds / 3600)}h ${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}m`;

async function loadDashboardData(user: AuthUser): Promise<DashboardData> {
  const db = getPrismaClient();
  const { start, end } = dayBounds();
  const assigned: Prisma.ProjectWhereInput = { OR: [
    { assignments: { some: { userId: user.id, endedAt: null } } },
    { AND: [{ teamMemberIds: { has: user.id } }, { assignments: { none: {} } }] },
  ] };
  const active: Prisma.ProjectWhereInput = { status: { notIn: ["COMPLETED", "CANCELLED"] } };
  const openTask: Prisma.TaskWhereInput = { status: { notIn: ["DONE", "CANCELLED", "DUPLICATE", "NOT_PLANNED"] } };
  const myTask: Prisma.TaskWhereInput = { OR: [{ assigneeUserId: user.id }, { assignments: { some: { userId: user.id } } }] };
  const todoItems = async () => (await db.todo.findMany({
    where: { ownerId: user.id, status: "OPEN" }, orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }], take: 5,
  })).map(t => ({ id: t.id, title: t.title, detail: t.dueDate ? `Due ${dateLabel(t.dueDate)}` : "No due date", status: label(t.priority), href: "/todo" }));
  const followItems = async (personal: boolean) => (await db.followUp.findMany({
    where: { status: "SCHEDULED", ...(personal ? { ownerId: user.id } : {}) },
    orderBy: { dueAt: "asc" }, take: 5,
  })).map(f => ({ id: f.id, title: f.title, detail: dateLabel(f.dueAt), status: f.dueAt < new Date() ? "Overdue" : "Upcoming", href: personal ? "/my-follow-ups" : "/apps/follow-ups" }));
  const projectItems = async (where: Prisma.ProjectWhereInput) => (await db.project.findMany({
    where: { AND: [where, active] }, orderBy: { updatedAt: "desc" }, take: 5,
    select: { id: true, name: true, status: true, updatedAt: true },
  })).map(p => ({ id: p.id, title: p.name, detail: `Updated ${dateLabel(p.updatedAt)}`, status: label(p.status), href: `/projects/${p.id}` }));
  if (user.role === "ADMIN") {
    const [inquiries, projects, tasks, overdue, queue, side] = await Promise.all([
      db.projectInquiry.count({ where: { status: "New" } }), db.project.count({ where: active }),
      db.task.count({ where: openTask }), db.followUp.count({ where: { status: "SCHEDULED", dueAt: { lt: new Date() } } }),
      db.projectInquiry.findMany({ where: { status: "New" }, orderBy: { createdAt: "desc" }, take: 5 }),
      followItems(false),
    ]);
    return {
      metrics: [
        { label: "New inquiries", value: String(inquiries), detail: "Awaiting review", href: "/inquiries" },
        { label: "Active projects", value: String(projects), detail: "Across the workspace", href: "/projects" },
        { label: "Open tasks", value: String(tasks), detail: "Across all projects", href: "/tasks" },
        { label: "Overdue follow-ups", value: String(overdue), detail: "Scheduled and past due", href: "/apps/follow-ups" },
      ],
      queueTitle: "Incoming inquiries", queueDescription: "Newest requests awaiting review.", queueHref: "/inquiries",
      queue: queue.map(i => ({ id: i.id, title: i.name, detail: i.itemName, status: i.status, href: "/inquiries" })),
      sideTitle: "Upcoming follow-ups", sideHref: "/apps/follow-ups", side,
    };
  }
  if (user.role === "CLIENT") {
    const client = await db.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    const clientId = client?.id ?? "00000000-0000-0000-0000-000000000000";
    const [projects, activeProjects, invoices, todos, queue, side] = await Promise.all([
      db.project.count({ where: { clientId } }), db.project.count({ where: { clientId, ...active } }),
      db.projectInvoice.count({ where: { sharedClientId: clientId, sharedAt: { not: null } } }),
      db.todo.count({ where: { ownerId: user.id, status: "OPEN" } }), projectItems({ clientId }), todoItems(),
    ]);
    return {
      metrics: [
        { label: "My projects", value: String(projects), detail: "All your projects", href: "/projects" },
        { label: "Active projects", value: String(activeProjects), detail: "In progress or planning", href: "/projects" },
        { label: "Shared invoices", value: String(invoices), detail: "Available to view", href: "/shared-invoices" },
        { label: "Open todos", value: String(todos), detail: "Your personal list", href: "/todo" },
      ],
      queueTitle: "Project updates", queueDescription: "Your recently updated active projects.", queueHref: "/projects", queue,
      sideTitle: "My todos", sideHref: "/todo", side,
    };
  }
  if (user.role === "SALESPERSON") {
    const [leads, opps, due, tracked, queue, side] = await Promise.all([
      db.lead.count({ where: { ownerId: user.id, convertedClientId: null } }),
      db.opportunity.count({ where: { ownerId: user.id, stage: { notIn: ["CLOSED_WON", "CLOSED_LOST"] } } }),
      db.followUp.count({ where: { ownerId: user.id, status: "SCHEDULED", dueAt: { lt: end }, OR: [{ opportunityId: null }, { opportunity: { ownerId: user.id } }] } }),
      db.workSession.aggregate({ where: { userId: user.id, startedAt: { gte: start, lt: end } }, _sum: { durationSeconds: true } }),
      db.opportunity.findMany({ where: { ownerId: user.id, stage: { notIn: ["CLOSED_WON", "CLOSED_LOST"] } }, orderBy: { updatedAt: "desc" }, take: 5, include: { lead: { select: { contactName: true } }, client: { select: { fullName: true } } } }),
      followItems(true),
    ]);
    return {
      metrics: [
        { label: "My leads", value: String(leads), detail: "Unconverted leads", href: "/leads" },
        { label: "Open opportunities", value: String(opps), detail: "In your pipeline", href: "/opportunities" },
        { label: "Follow-ups due", value: String(due), detail: "Today or overdue", href: "/my-follow-ups" },
        { label: "Hours today", value: hours(tracked._sum.durationSeconds ?? 0), detail: "Recorded sessions", href: "/my-activities" },
      ],
      queueTitle: "Sales pipeline", queueDescription: "Your recently updated open opportunities.", queueHref: "/opportunities",
      queue: queue.map(o => ({ id: o.id, title: o.client?.fullName ?? o.lead?.contactName ?? o.contactNameSnapshot ?? "Opportunity", detail: o.serviceTypeSnapshot ?? "Opportunity", status: label(o.stage), href: `/opportunities/${o.id}` })), side,
      sideTitle: "My follow-ups", sideHref: "/my-follow-ups",
    };
  }
  const [projects, tasks, tracked, todos, queue, side] = await Promise.all([
    db.project.count({ where: { AND: [assigned, active] } }), db.task.count({ where: { AND: [myTask, openTask] } }),
    db.workSession.aggregate({ where: { userId: user.id, startedAt: { gte: start, lt: end } }, _sum: { durationSeconds: true } }),
    db.todo.count({ where: { ownerId: user.id, status: "OPEN" } }),
    db.task.findMany({ where: { AND: [myTask, openTask] }, orderBy: [{ priority: "desc" }, { updatedAt: "desc" }], take: 5, include: { project: { select: { name: true } } } }),
    todoItems(),
  ]);
  return {
    metrics: [
      { label: "Assigned projects", value: String(projects), detail: "Active projects", href: "/projects" },
      { label: "Open tasks", value: String(tasks), detail: "Assigned to you", href: "/tasks" },
      { label: "Hours today", value: hours(tracked._sum.durationSeconds ?? 0), detail: "Recorded sessions", href: "/my-activities" },
      { label: "Open todos", value: String(todos), detail: "Your personal list", href: "/todo" },
    ],
    queueTitle: "My task queue", queueDescription: "Open tasks, ordered by priority.", queueHref: "/tasks",
    queue: queue.map(t => ({ id: t.id, title: t.title, detail: t.project?.name ?? "Individual task", status: label(t.status), href: "/tasks" })),
    sideTitle: "My todos", sideHref: "/todo", side,
  };
}

// Short-lived, account-scoped cache. Authentication is checked before every call.
const dashboardCache = new Map<string, { expires: number; value: Promise<DashboardData> }>();
export function getDashboardData(user: AuthUser): Promise<DashboardData> {
  const key = user.role + ":" + user.id;
  const now = Date.now();
  const cached = dashboardCache.get(key);
  if (cached && cached.expires > now) return cached.value;
  if (dashboardCache.size >= 500) {
    for (const [id, entry] of dashboardCache) if (entry.expires <= now) dashboardCache.delete(id);
    if (dashboardCache.size >= 500) dashboardCache.delete(dashboardCache.keys().next().value!);
  }
  const value = loadDashboardData(user).catch(error => {
    if (dashboardCache.get(key)?.value === value) dashboardCache.delete(key);
    throw error;
  });
  dashboardCache.set(key, { expires: now + 10000, value });
  return value;
}
