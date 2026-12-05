import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";
import { signWorkScreenshot } from "@/lib/storage/backblaze-b2";

type DiaryScreenshot = { time: string; capturedAt: string; activityPercent: number; note: string; imageUrl: string };
type DiaryEntry = { date: string; employeeId: string; employeeName: string; workedMinutes: number; activeMinutes: number; focusPercent: number; screenshots: DiaryScreenshot[]; notes: string[] };
type RouteContext = { params: Promise<{ projectId: string }> };
const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const timeLabel = (date: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit" }).format(date);

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Please sign in to view the work diary." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const { projectId } = await context.params;
    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, teamMemberIds: true, createdById: true, client: { select: { userId: true } }, assignments: { select: { userId: true } } } });
    if (!project) return extensionCorsJson(request, { error: "Project not found." }, { status: 404 });
    const isProjectMember = project.teamMemberIds.includes(user.id) || project.assignments.some((assignment) => assignment.userId === user.id);
    const isProjectClient = project.client.userId === user.id;
    if (user.role !== "ADMIN" && !isProjectMember && !isProjectClient && project.createdById !== user.id) {
      return extensionCorsJson(request, { error: "You do not have access to this project diary." }, { status: 403 });
    }

    const [sessions, manualEntries] = await Promise.all([prisma.workSession.findMany({
      where: { projectId },
      select: { id: true, userId: true, startedAt: true, endedAt: true, durationSeconds: true, note: true, screenshots: { select: { id: true, capturedAt: true, storageKey: true, mimeType: true, fileSizeBytes: true } }, user: { select: { email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } } } },
      orderBy: { startedAt: "asc" },
    }), prisma.projectManualWorkEntry.findMany({ where: { projectId }, select: { date: true, minutes: true } })]);
    const grouped = new Map<string, DiaryEntry>();
    for (const session of sessions) {
      const date = dateKey(session.startedAt);
      const name = session.user.adminProfile?.name ?? session.user.employeeProfile?.name ?? session.user.salespersonProfile?.name ?? session.user.email ?? "Team member";
      const key = `${date}:${session.userId}`;
      let entry = grouped.get(key);
      if (session.endedAt || session.screenshots.length) {
        entry ??= { date, employeeId: session.userId, employeeName: name, workedMinutes: 0, activeMinutes: 0, focusPercent: 0, screenshots: [], notes: [] };
        if (session.endedAt) entry.workedMinutes += Math.floor(session.durationSeconds / 60);
        if (session.note?.trim() && !entry.notes.includes(session.note.trim())) entry.notes.push(session.note.trim());
        grouped.set(key, entry);
      }
      for (const screenshot of session.screenshots) {
        if (!screenshot.storageKey) continue;
        const capturedDate = dateKey(screenshot.capturedAt);
        const screenshotEntryKey = `${capturedDate}:${session.userId}`;
        const screenshotEntry = grouped.get(screenshotEntryKey) ?? { date: capturedDate, employeeId: session.userId, employeeName: name, workedMinutes: 0, activeMinutes: 0, focusPercent: 0, screenshots: [], notes: [] };
        screenshotEntry.screenshots.push({ time: timeLabel(screenshot.capturedAt), capturedAt: screenshot.capturedAt.toISOString(), activityPercent: 0, note: session.note ?? "", imageUrl: await signWorkScreenshot(screenshot.storageKey) });
        grouped.set(screenshotEntryKey, screenshotEntry);
      }
    }
    const entries = [...grouped.values()];
    for (const entry of entries) entry.screenshots.sort((left, right) => right.capturedAt.localeCompare(left.capturedAt));
    const manualMinutesByDate = Object.fromEntries(manualEntries.map((entry) => [entry.date.toISOString().slice(0, 10), entry.minutes]));
    return extensionCorsJson(request, { entries, manualMinutesByDate }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[projects/work-diary] Could not load work records:", error);
    return extensionCorsJson(request, { error: "Work diary is currently unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
