import { lockTrackingAccount } from "@/features/work-diary/tracking-policy";
import type { Prisma } from "@/generated/prisma/client";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";

const dhakaDateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const addDays = (dateKey: string, days: number) => {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const startOfDhakaDate = (dateKey: string) => new Date(`${dateKey}T00:00:00+06:00`);

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Your sign-in session has expired." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    if (!user.extensionSessionId) return extensionCorsJson(request, { error: "An active extension session is required." }, { status: 401 });
    const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
    if (!/^[0-9a-f-]{36}$/i.test(projectId)) return extensionCorsJson(request, { error: "Choose a valid project." }, { status: 400 });

    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, teamMemberIds: true, createdById: true, assignments: { select: { userId: true, endedAt: true } } } });
    if (!project) return extensionCorsJson(request, { error: "Project not found." }, { status: 404 });
    const isProjectMember = project.assignments.length ? project.assignments.some((assignment) => assignment.userId === user.id && !assignment.endedAt) : project.teamMemberIds.includes(user.id);
    if (user.role !== "ADMIN" && !isProjectMember) {
      return extensionCorsJson(request, { error: "You do not have access to this project's work time." }, { status: 403 });
    }

    const today = dhakaDateKey(new Date());
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
    const daysSinceMonday = (weekday + 6) % 7;
    const weekStart = addDays(today, -daysSinceMonday);
    const todayStart = startOfDhakaDate(today).getTime();
    const weekStartTime = startOfDhakaDate(weekStart).getTime();
    const tomorrow = startOfDhakaDate(addDays(today, 1)).getTime();
    const sessions = await prisma.workSession.findMany({
      where: { projectId, userId: user.id, startedAt: { lt: new Date(tomorrow) }, AND: [{ endedAt: { not: null } }, { endedAt: { gt: new Date(weekStartTime) } }] },
      select: { startedAt: true, endedAt: true },
    });
    const sumOverlap = (from: number, to: number) => sessions.reduce((total, session) => {
      if (!session.endedAt) return total;
      const start = Math.max(session.startedAt.getTime(), from);
      const end = Math.min(session.endedAt.getTime(), to);
      return total + Math.max(0, Math.floor((end - start) / 1000));
    }, 0);
    return extensionCorsJson(request, { todaySeconds: sumOverlap(todayStart, tomorrow), weekSeconds: sumOverlap(weekStartTime, tomorrow), date: today, weekStart }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[work-diary/sessions] Could not load work-time totals:", error);
    return extensionCorsJson(request, { error: "Could not load your work-time totals." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Your sign-in session has expired." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    if (!user.extensionSessionId) return extensionCorsJson(request, { error: "An active extension session is required." }, { status: 401 });
    const body = await request.json() as { action?: unknown; id?: unknown; nextSessionId?: unknown; projectId?: unknown; startedAt?: unknown; endedAt?: unknown; note?: unknown };
    if (typeof body.id !== "string" || typeof body.projectId !== "string" || typeof body.startedAt !== "string") {
      return extensionCorsJson(request, { error: "A session ID, project, and start time are required." }, { status: 400 });
    }
    const sessionId = body.id;
    const projectId = body.projectId;
    const startedAt = new Date(body.startedAt);
    if (!/^[0-9a-f-]{36}$/i.test(sessionId) || !/^[0-9a-f-]{36}$/i.test(projectId) || Number.isNaN(startedAt.getTime())) {
      return extensionCorsJson(request, { error: "The work session times are invalid." }, { status: 400 });
    }
    const action = body.action === "start" ? "start" : body.action === "stop" ? "stop" : body.action === "rollover" ? "rollover" : "complete";
    const endedAt = typeof body.endedAt === "string" ? new Date(body.endedAt) : null;
    const durationSeconds = endedAt ? Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000) : 0;
    if ((action !== "start" && (!endedAt || Number.isNaN(endedAt.getTime()) || durationSeconds < 0 || durationSeconds > 24 * 60 * 60)) || (action === "start" && body.endedAt !== undefined) || (action === "rollover" && (typeof body.nextSessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.nextSessionId) || body.nextSessionId === body.id))) {
      return extensionCorsJson(request, { error: "The work session times are invalid." }, { status: 400 });
    }

    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, teamMemberIds: true } });
    if (!project) return extensionCorsJson(request, { error: "Project not found." }, { status: 404 });
    const assignment = await prisma.projectAssignment.findFirst({
      where: { projectId: project.id, userId: user.id, assignedAt: { lte: action === "start" ? startedAt : endedAt! }, OR: [{ endedAt: null }, { endedAt: { gte: startedAt } }] },
      orderBy: { assignedAt: "desc" },
      select: { id: true },
    });
    if (user.role === "CLIENT" || (user.role !== "ADMIN" && !project.teamMemberIds.includes(user.id) && !assignment)) {
      return extensionCorsJson(request, { error: "You are not assigned to this project." }, { status: 403 });
    }
    const note = typeof body.note === "string" ? body.note.slice(0, 2000) : null;
    if (startedAt.getTime() > Date.now() + 60000 || (endedAt && endedAt.getTime() > Date.now() + 60000)) {
      return extensionCorsJson(request, { error: "Future work time is invalid." }, { status: 400 });
    }
    return await prisma.$transaction(async (transaction) => {
      await lockTrackingAccount(transaction, user.id);
      if (user.extensionSessionId) {
        const account = await transaction.user.findUnique({ where: { id: user.id }, select: { activeExtensionSessionId: true } });
        if (account?.activeExtensionSessionId !== user.extensionSessionId) return extensionCorsJson(request, { error: "This extension session was replaced." }, { status: 401 });
      }
      const prior = await transaction.workSession.findUnique({ where: { id: sessionId }, select: { startedAt: true, userId: true, projectId: true } });
      if (prior && (prior.userId !== user.id || prior.projectId !== project.id || prior.startedAt.getTime() !== startedAt.getTime())) {
        return extensionCorsJson(request, { error: "Session identity does not match." }, { status: 409 });
      }
      const runInTransaction = <T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) => operation(transaction);
      let session;
      if (action === "start") {
        session = await transaction.workSession.upsert({
          where: { id: sessionId },
          update: {},
          create: { id: sessionId, projectId: project.id, userId: user.id, assignmentId: assignment?.id, source: "TRACKED", startedAt, endedAt: null, durationSeconds: 0, note },
          select: { id: true, durationSeconds: true, endedAt: true, userId: true, projectId: true },
        });
        if (session.userId !== user.id || session.projectId !== project.id) {
          return extensionCorsJson(request, { error: "This work session ID is already assigned to another session." }, { status: 409 });
        }
      } else if (action === "stop") {
        const stopped = await runInTransaction(async (transaction) => {
          const updated = await transaction.workSession.updateMany({
            where: { id: sessionId, projectId: project.id, userId: user.id, endedAt: null },
            data: { endedAt: endedAt!, durationSeconds, note },
          });
          const existing = await transaction.workSession.findUnique({ where: { id: sessionId }, select: { id: true, userId: true, projectId: true, durationSeconds: true, endedAt: true } });
          if (updated.count === 1) {
            await transaction.project.update({ where: { id: project.id }, data: { totalWorkSeconds: { increment: durationSeconds } } });
            if (durationSeconds > 0) await transaction.projectWorkerWorkTotal.upsert({ where: { projectId_userId: { projectId: project.id, userId: user.id } }, create: { projectId: project.id, userId: user.id, totalWorkSeconds: durationSeconds }, update: { totalWorkSeconds: { increment: durationSeconds } } });
          }
          return { updated, existing };
        });
        const { updated, existing } = stopped;
        if (!existing || existing.userId !== user.id || existing.projectId !== project.id || (updated.count === 0 && existing.endedAt?.getTime() !== endedAt!.getTime())) {
          return extensionCorsJson(request, { error: "The active work session could not be finalized." }, { status: 409 });
        }
        session = { id: existing.id, durationSeconds: existing.durationSeconds, endedAt: existing.endedAt };
      } else if (action === "rollover") {
        session = await runInTransaction(async (transaction) => {
          const updated = await transaction.workSession.updateMany({
            where: { id: sessionId, projectId: project.id, userId: user.id, endedAt: null },
            data: { endedAt: endedAt!, durationSeconds, note },
          });
          const existing = await transaction.workSession.findUnique({ where: { id: sessionId }, select: { id: true, userId: true, projectId: true, durationSeconds: true, endedAt: true } });
          if (!existing || existing.userId !== user.id || existing.projectId !== project.id || (updated.count === 0 && existing.endedAt?.getTime() !== endedAt!.getTime())) {
            return null;
          }
          if (updated.count === 1) {
            await transaction.project.update({ where: { id: project.id }, data: { totalWorkSeconds: { increment: durationSeconds } } });
            if (durationSeconds > 0) await transaction.projectWorkerWorkTotal.upsert({ where: { projectId_userId: { projectId: project.id, userId: user.id } }, create: { projectId: project.id, userId: user.id, totalWorkSeconds: durationSeconds }, update: { totalWorkSeconds: { increment: durationSeconds } } });
          }
          const next = await transaction.workSession.upsert({
            where: { id: body.nextSessionId as string },
            update: {},
            create: { id: body.nextSessionId as string, projectId: project.id, userId: user.id, assignmentId: assignment?.id, source: "TRACKED", startedAt: endedAt!, endedAt: null, durationSeconds: 0, note },
            select: { id: true },
          });
          return { id: existing.id, durationSeconds: existing.durationSeconds, endedAt: existing.endedAt, nextSessionId: next.id };
        });
        if (!session) return extensionCorsJson(request, { error: "The previous work session could not be finalized." }, { status: 409 });
      } else {
        session = await runInTransaction(async (transaction) => {
          const existing = await transaction.workSession.findUnique({ where: { id: sessionId }, select: { id: true, userId: true, projectId: true, durationSeconds: true, endedAt: true } });
          if (existing) return existing.userId === user.id && existing.projectId === project.id ? existing : null;
          const created = await transaction.workSession.create({
            data: { id: sessionId, projectId: project.id, userId: user.id, assignmentId: assignment?.id, source: "TRACKED", startedAt, endedAt: endedAt!, durationSeconds, note },
            select: { id: true, durationSeconds: true, endedAt: true, userId: true, projectId: true },
          });
          await transaction.project.update({ where: { id: project.id }, data: { totalWorkSeconds: { increment: durationSeconds } } });
          if (durationSeconds > 0) await transaction.projectWorkerWorkTotal.upsert({ where: { projectId_userId: { projectId: project.id, userId: user.id } }, create: { projectId: project.id, userId: user.id, totalWorkSeconds: durationSeconds }, update: { totalWorkSeconds: { increment: durationSeconds } } });
          return created;
        });
        if (!session) return extensionCorsJson(request, { error: "This work session ID is already assigned to another session." }, { status: 409 });
      }
      return extensionCorsJson(request, { session }, { headers: { "Cache-Control": "no-store" } });
    }, { timeout: 20000 });

  } catch (error) {
    console.error("[work-diary/sessions] Could not save work session:", error);
    return extensionCorsJson(request, { error: "Could not save this work session." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
