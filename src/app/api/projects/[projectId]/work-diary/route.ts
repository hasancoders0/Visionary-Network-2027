import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";
import { signWorkScreenshot } from "@/lib/storage/backblaze-b2";

type DiaryScreenshot = { time: string; capturedAt: string; note: string; imageUrl: string };
type DiaryEntry = { date: string; employeeId: string; employeeName: string; workedMinutes: number; screenshots: DiaryScreenshot[]; notes: string[]; timeRanges: { startedAt: string; endedAt: string | null }[] };
type RouteContext = { params: Promise<{ projectId: string }> };
const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const timeLabel = (date: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit" }).format(date);
const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};
const dhakaMidnight = (date: string) => new Date(`${date}T00:00:00+06:00`).getTime();
const displayName = (user: { email: string | null; adminProfile: { name: string | null } | null; employeeProfile: { name: string | null } | null; salespersonProfile: { name: string | null } | null }) => user.adminProfile?.name ?? user.employeeProfile?.name ?? user.salespersonProfile?.name ?? user.email ?? "Team member";

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Please sign in to view the work diary." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const { projectId } = await context.params;
    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, totalWorkSeconds: true, teamMemberIds: true, createdById: true, client: { select: { userId: true } }, assignments: { select: { userId: true, endedAt: true } } } });
    if (!project) return extensionCorsJson(request, { error: "Project not found." }, { status: 404 });
    const isProjectMember = project.assignments.length ? project.assignments.some((assignment) => assignment.userId === user.id && !assignment.endedAt) : project.teamMemberIds.includes(user.id);
    const isProjectClient = project.client.userId === user.id;
    if (user.role !== "ADMIN" && !isProjectMember && !isProjectClient) {
      return extensionCorsJson(request, { error: "You do not have access to this project diary." }, { status: 403 });
    }

    const today = dateKey(new Date());
    const todayDate = new Date(`${today}T00:00:00Z`);
    const diaryStartDate = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() - 1, 1)).toISOString().slice(0, 10);
    const weekday = todayDate.getUTCDay();
    const weekStart = addDays(today, -((weekday + 6) % 7));
    const lastWeekStart = addDays(weekStart, -7);
    const todayStart = dhakaMidnight(today);
    const tomorrow = dhakaMidnight(addDays(today, 1));
    const weekStartTime = dhakaMidnight(weekStart);
    const nextWeekStartTime = dhakaMidnight(addDays(weekStart, 7));
    const lastWeekStartTime = dhakaMidnight(lastWeekStart);
    if (new URL(request.url).searchParams.get("summary") === "1") {
      const [recentSessions, recentManual, recentWorkerManual, lifetimeManual, legacySessions] = await Promise.all([
        prisma.workSession.findMany({ where: { projectId, endedAt: { gt: new Date(lastWeekStartTime) }, startedAt: { lt: new Date(tomorrow) } }, select: { startedAt: true, endedAt: true } }),
        prisma.projectManualWorkEntry.findMany({ where: { projectId, date: { gte: new Date(`${lastWeekStart}T00:00:00Z`), lt: new Date(`${addDays(today, 1)}T00:00:00Z`) } }, select: { date: true, minutes: true } }),
        prisma.projectWorkerManualWorkEntry.findMany({ where: { projectId, date: { gte: new Date(`${lastWeekStart}T00:00:00Z`), lt: new Date(`${addDays(today, 1)}T00:00:00Z`) } }, select: { date: true, minutes: true } }),
        project.totalWorkSeconds === 0 ? prisma.projectManualWorkEntry.aggregate({ where: { projectId }, _sum: { minutes: true } }) : Promise.resolve(null),
        project.totalWorkSeconds === 0 ? prisma.workSession.aggregate({ where: { projectId, endedAt: { not: null } }, _sum: { durationSeconds: true } }) : Promise.resolve(null),
      ]);
      const period = (from: string, to: string) => {
        const start = dhakaMidnight(from), end = dhakaMidnight(to);
        const tracked = recentSessions.reduce((sum, session) => sum + (session.endedAt ? Math.max(0, Math.floor((Math.min(session.endedAt.getTime(), end) - Math.max(session.startedAt.getTime(), start)) / 1000)) : 0), 0);
        const manual = [...recentManual, ...recentWorkerManual].reduce((sum, entry) => {
          const date = entry.date.toISOString().slice(0, 10);
          return sum + (date >= from && date < to ? entry.minutes * 60 : 0);
        }, 0);
        return tracked + manual;
      };
      return extensionCorsJson(request, { summary: {
        todaySeconds: period(today, addDays(today, 1)),
        thisWeekSeconds: period(weekStart, addDays(weekStart, 7)),
        lastWeekSeconds: period(lastWeekStart, weekStart),
        totalWorkSeconds: project.totalWorkSeconds || (legacySessions?._sum.durationSeconds ?? 0) + (lifetimeManual?._sum.minutes ?? 0) * 60,
      } }, { headers: { "Cache-Control": "no-store" } });
    }
    const [sessions, manualTotal, manualEntries, workerManualEntries, workerTotals] = await Promise.all([
      prisma.workSession.findMany({
        where: { projectId, startedAt: { lt: new Date(tomorrow) }, OR: [{ startedAt: { gte: new Date(`${diaryStartDate}T00:00:00+06:00`) } }, { endedAt: { gt: new Date(`${diaryStartDate}T00:00:00+06:00`) } }] },
        select: { id: true, userId: true, startedAt: true, endedAt: true, durationSeconds: true, note: true, screenshots: { select: { id: true, capturedAt: true, storageKey: true } }, user: { select: { email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } } } },
        orderBy: { startedAt: "asc" },
      }),
      prisma.projectManualWorkEntry.aggregate({ where: { projectId }, _sum: { minutes: true } }),
      prisma.projectManualWorkEntry.findMany({ where: { projectId, date: { gte: new Date(`${lastWeekStart}T00:00:00.000Z`), lt: new Date(`${addDays(today, 1)}T00:00:00.000Z`) } }, select: { date: true, minutes: true } }),
      prisma.projectWorkerManualWorkEntry.findMany({ where: { projectId, date: { gte: new Date(`${diaryStartDate}T00:00:00.000Z`), lt: new Date(`${addDays(today, 1)}T00:00:00.000Z`) } }, select: { userId: true, date: true, minutes: true } }),
      prisma.projectWorkerWorkTotal.findMany({ where: { projectId }, select: { userId: true, totalWorkSeconds: true, user: { select: { email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } } } } }),
    ]);

    // Older projects may predate the persisted project-wide total.
    let totalWorkSeconds = project.totalWorkSeconds;
    if (totalWorkSeconds === 0) {
      const [legacySessions, legacyManual] = await Promise.all([
        prisma.workSession.aggregate({ where: { projectId, endedAt: { not: null } }, _sum: { durationSeconds: true } }),
        Promise.resolve(manualTotal),
      ]);
      const legacyTotal = (legacySessions._sum.durationSeconds ?? 0) + (legacyManual._sum.minutes ?? 0) * 60;
      if (legacyTotal > 0) {
        const backfill = await prisma.project.updateMany({ where: { id: projectId, totalWorkSeconds: 0 }, data: { totalWorkSeconds: legacyTotal } });
        totalWorkSeconds = backfill.count ? legacyTotal : (await prisma.project.findUnique({ where: { id: projectId }, select: { totalWorkSeconds: true } }))?.totalWorkSeconds ?? 0;
      }
    }

    const byWorker = new Map<string, { userId: string; name: string; todaySeconds: number; thisWeekSeconds: number; lastWeekSeconds: number; totalWorkSeconds: number }>();
    for (const total of workerTotals) byWorker.set(total.userId, { userId: total.userId, name: displayName(total.user), todaySeconds: 0, thisWeekSeconds: 0, lastWeekSeconds: 0, totalWorkSeconds: total.totalWorkSeconds });
    const overlap = (session: typeof sessions[number], from: number, to: number) => session.endedAt ? Math.max(0, Math.floor((Math.min(session.endedAt.getTime(), to) - Math.max(session.startedAt.getTime(), from)) / 1000)) : 0;
    const persistedWorkerIds = new Set(workerTotals.map((total) => total.userId));
    for (const session of sessions) {
      const name = displayName(session.user);
      const hasActivity = !session.endedAt || session.durationSeconds > 0 || session.screenshots.length > 0;
      if (hasActivity) {
        const worker = byWorker.get(session.userId) ?? { userId: session.userId, name, todaySeconds: 0, thisWeekSeconds: 0, lastWeekSeconds: 0, totalWorkSeconds: 0 };
        worker.name = name;
        worker.todaySeconds += overlap(session, todayStart, tomorrow);
        worker.thisWeekSeconds += overlap(session, weekStartTime, nextWeekStartTime);
        worker.lastWeekSeconds += overlap(session, lastWeekStartTime, weekStartTime);
        // Keep compatibility for records added before the lifetime-total migration is applied.
        if (!persistedWorkerIds.has(session.userId) && session.endedAt) worker.totalWorkSeconds += session.durationSeconds;
        byWorker.set(session.userId, worker);
      }
    }
    const manualMinutesByWorkerAndDate: Record<string, Record<string, number>> = {};
    for (const entry of workerManualEntries) {
      const date = entry.date.toISOString().slice(0, 10);
      const worker = byWorker.get(entry.userId);
      if (worker) {
        const seconds = entry.minutes * 60;
        if (date === today) worker.todaySeconds += seconds;
        if (date >= weekStart && date < addDays(weekStart, 7)) worker.thisWeekSeconds += seconds;
        if (date >= lastWeekStart && date < weekStart) worker.lastWeekSeconds += seconds;
      }
      manualMinutesByWorkerAndDate[entry.userId] ??= {};
      manualMinutesByWorkerAndDate[entry.userId][date] = entry.minutes;
    }
    const members = [...byWorker.values()].sort((a, b) => b.totalWorkSeconds - a.totalWorkSeconds || a.name.localeCompare(b.name));

    const grouped = new Map<string, DiaryEntry>();
    for (const session of sessions) {
      const name = displayName(session.user);
      const firstDate = dateKey(session.startedAt);
      const startDate = firstDate < diaryStartDate ? diaryStartDate : firstDate;
      const endDate = session.endedAt ? dateKey(session.endedAt) : firstDate;
      for (let date = startDate; date <= endDate && date <= today; date = addDays(date, 1)) {
        const dayStart = dhakaMidnight(date);
        const dayEnd = dhakaMidnight(addDays(date, 1));
        const start = Math.max(session.startedAt.getTime(), dayStart);
        const end = session.endedAt ? Math.min(session.endedAt.getTime(), dayEnd) : null;
        if (end !== null && end <= start) continue;
        const key = `${date}:${session.userId}`;
        const entry = grouped.get(key) ?? { date, employeeId: session.userId, employeeName: name, workedMinutes: 0, screenshots: [], notes: [], timeRanges: [] };
        if (end !== null) entry.workedMinutes += Math.floor((end - start) / 60000);
        entry.timeRanges.push({ startedAt: new Date(start).toISOString(), endedAt: end === null ? null : new Date(end).toISOString() });
        if (session.note?.trim() && !entry.notes.includes(session.note.trim())) entry.notes.push(session.note.trim());
        grouped.set(key, entry);
      }
      for (const screenshot of session.screenshots) {
        if (!screenshot.storageKey) continue;
        const capturedDate = dateKey(screenshot.capturedAt);
        const screenshotEntryKey = `${capturedDate}:${session.userId}`;
        const screenshotEntry = grouped.get(screenshotEntryKey) ?? { date: capturedDate, employeeId: session.userId, employeeName: name, workedMinutes: 0, screenshots: [], notes: [], timeRanges: [] };
        screenshotEntry.screenshots.push({ time: timeLabel(screenshot.capturedAt), capturedAt: screenshot.capturedAt.toISOString(), note: session.note ?? "", imageUrl: await signWorkScreenshot(screenshot.storageKey) });
        grouped.set(screenshotEntryKey, screenshotEntry);
      }
    }
    const entries = [...grouped.values()];
    for (const entry of entries) entry.screenshots.sort((left, right) => right.capturedAt.localeCompare(left.capturedAt));
    const sumManualRange = (from: string, to: string) => manualEntries.reduce((sum, entry) => {
      const date = entry.date.toISOString().slice(0, 10);
      return sum + (date >= from && date < to ? entry.minutes * 60 : 0);
    }, 0);
    const summary = {
      todaySeconds: members.reduce((sum, member) => sum + member.todaySeconds, 0) + sumManualRange(today, addDays(today, 1)),
      thisWeekSeconds: members.reduce((sum, member) => sum + member.thisWeekSeconds, 0) + sumManualRange(weekStart, addDays(weekStart, 7)),
      lastWeekSeconds: members.reduce((sum, member) => sum + member.lastWeekSeconds, 0) + sumManualRange(lastWeekStart, weekStart),
      totalWorkSeconds,
    };
    return extensionCorsJson(request, { entries, members, manualMinutesByWorkerAndDate, summary }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[projects/work-diary] Could not load work records:", error);
    return extensionCorsJson(request, { error: "Work diary is currently unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
