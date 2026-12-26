import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { signWorkScreenshot } from "@/lib/storage/backblaze-b2";
import type { WorkDiaryEntry } from "@/components/work-diary/types";

const headers = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const addDays = (key: string, days: number) => {
  const date = new Date(key + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const midnight = (key: string) => new Date(key + "T00:00:00+06:00").getTime();
// An abandoned tracker session must not keep accumulating time indefinitely.
// Match the maximum duration accepted by the session endpoint.
const MAX_SESSION_MS = 24 * 60 * 60 * 1000;
function sessionEnd(start: Date, end: Date | null, now: number) {
  const from = start.getTime();
  const to = end?.getTime() ?? now;
  return to >= from && to - from <= MAX_SESSION_MS ? to : null;
}
const timeLabel = (date: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit" }).format(date);
const profileSelect = { id: true, email: true, role: true, status: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } } as const;
type Staff = { id: string; email: string | null; role: string; status: string; adminProfile: { name: string | null } | null; employeeProfile: { name: string | null } | null; salespersonProfile: { name: string | null } | null };
const staffView = (u: Staff) => ({ id: u.id, name: u.adminProfile?.name ?? u.employeeProfile?.name ?? u.salespersonProfile?.name ?? u.email ?? "Team member", role: u.role, status: u.status });

export async function GET(request: Request) {
  const viewer = await getAuthenticatedUser(request);
  if (!viewer) return json({ error: "Please sign in." }, 401);
  const params = new URL(request.url).searchParams;
  const prisma = getPrismaClient();
  const staffRoles = ["ADMIN", "EMPLOYEE", "SALESPERSON"] as const;
  try {
    if (params.get("directory") === "1") {
      if (viewer.role !== "ADMIN") return json({ error: "Administrator access required." }, 403);
      const users = await prisma.user.findMany({ where: { role: { in: [...staffRoles] } }, select: profileSelect });
      const today = dayKey(new Date());
      const monthStart = today.slice(0, 7) + "-01";
      const start = midnight(monthStart), end = midnight(addDays(today, 1)), todayStart = midnight(today);
      const [sessions, manual] = await Promise.all([
        prisma.workSession.findMany({
          where: { startedAt: { lt: new Date(end) }, OR: [{ startedAt: { gte: new Date(start) } }, { endedAt: { gt: new Date(start) } }] },
          select: { userId: true, startedAt: true, endedAt: true },
        }),
        prisma.projectWorkerManualWorkEntry.findMany({
          where: { date: { gte: new Date(monthStart + "T00:00:00Z"), lt: new Date(addDays(today, 1) + "T00:00:00Z") } },
          select: { userId: true, date: true, minutes: true },
        }),
      ]);
      const totals = new Map<string, { mtd: number; today: number }>();
      const add = (id: string, mtd: number, today: number) => {
        const current = totals.get(id) ?? { mtd: 0, today: 0 };
        current.mtd += mtd; current.today += today; totals.set(id, current);
      };
      const now = Date.now();
      for (const session of sessions) {
        const effectiveEnd = sessionEnd(session.startedAt, session.endedAt, now);
        if (effectiveEnd === null) continue;
        const from = session.startedAt.getTime(), to = Math.min(effectiveEnd, end);
        const overlap = (boundary: number) => Math.max(0, Math.floor((to - Math.max(from, boundary)) / 1000));
        add(session.userId, overlap(start), overlap(todayStart));
      }
      for (const entry of manual) add(entry.userId, entry.minutes * 60, entry.date.toISOString().slice(0, 10) === today ? entry.minutes * 60 : 0);
      const staff = users.map(user => ({ ...staffView(user), ...(totals.get(user.id) ?? { mtd: 0, today: 0 }) }))
        .sort((a, b) => b.mtd - a.mtd || a.name.localeCompare(b.name));
      return json({ viewerId: viewer.id, staff });
    }
    const userId = params.get("userId") || viewer.id;
    if (userId !== viewer.id && viewer.role !== "ADMIN") return json({ error: "Access denied." }, 403);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return json({ error: "Invalid user." }, 400);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
    if (!user || !staffRoles.some(role => role === user.role)) return json({ error: "Staff member not found." }, 404);

    const today = dayKey(new Date());
    const monthStart = today.slice(0, 7) + "-01";
    const previous = new Date(monthStart + "T00:00:00Z");
    previous.setUTCMonth(previous.getUTCMonth() - 1);
    const lastMonth = previous.toISOString().slice(0, 10);
    const weekStart = addDays(today, -((new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7));
    const endKey = addDays(today, 1);
    const startKey = lastMonth < weekStart ? lastMonth : weekStart;
    const requested = params.get("date") || today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requested) || requested < startKey || requested > today || !Number.isFinite(midnight(requested)) || dayKey(new Date(midnight(requested))) !== requested) return json({ error: "Invalid diary date." }, 400);
    const [sessions, manual] = await Promise.all([
      prisma.workSession.findMany({
        where: { userId, startedAt: { lt: new Date(midnight(endKey)) }, OR: [{ startedAt: { gte: new Date(midnight(startKey)) } }, { endedAt: { gt: new Date(midnight(startKey)) } }] },
        select: { startedAt: true, endedAt: true, note: true, project: { select: { name: true } },
          screenshots: { where: { capturedAt: { gte: new Date(midnight(requested)), lt: new Date(midnight(addDays(requested, 1))) } }, select: { capturedAt: true, storageKey: true } } },
      }),
      prisma.projectWorkerManualWorkEntry.findMany({ where: { userId, date: { gte: new Date(startKey + "T00:00:00Z"), lt: new Date(endKey + "T00:00:00Z") } }, select: { date: true, minutes: true } }),
    ]);
    const entries = new Map<string, WorkDiaryEntry>();
    const manualMinutes: Record<string, number> = {};
    const metrics = { monthToDate: 0, lastMonth: 0, thisWeek: 0, today: 0 };
    function addSeconds(key: string, seconds: number) {
      if (key >= monthStart) metrics.monthToDate += seconds;
      else if (key >= lastMonth) metrics.lastMonth += seconds;
      if (key >= weekStart) metrics.thisWeek += seconds;
      if (key === today) metrics.today += seconds;
    }
    const now = Date.now();
    let excludedSessions = 0;
    for (const session of sessions) {
      const effectiveEnd = sessionEnd(session.startedAt, session.endedAt, now);
      if (effectiveEnd === null) { excludedSessions++; continue; }
      const first = dayKey(session.startedAt);
      const last = session.endedAt ? dayKey(session.endedAt) : today;
      for (let key = first < startKey ? startKey : first; key <= last && key <= today; key = addDays(key, 1)) {
        const start = Math.max(session.startedAt.getTime(), midnight(key));
        const end = Math.min(effectiveEnd, midnight(addDays(key, 1)));
        if (end <= start) continue;
        const seconds = Math.floor((end - start) / 1000);
        addSeconds(key, seconds);
        const entry = entries.get(key) ?? { date: key, employeeId: userId, employeeName: staffView(user).name, workedMinutes: 0, screenshots: [], timeRanges: [], notes: [] };
        entry.workedMinutes += seconds / 60;
        entry.timeRanges?.push({ startedAt: new Date(start).toISOString(), endedAt: session.endedAt ? new Date(end).toISOString() : null });
        if (session.note?.trim()) entry.notes?.push(session.project.name + " · " + session.note.trim());
        entries.set(key, entry);
      }
      const entry = entries.get(requested);
      if (entry) for (const shot of session.screenshots) {
        if (shot.storageKey) entry.screenshots.push({ time: timeLabel(shot.capturedAt), capturedAt: shot.capturedAt.toISOString(), note: session.note ?? "", imageUrl: await signWorkScreenshot(shot.storageKey) });
      }
    }
    for (const item of manual) {
      const key = item.date.toISOString().slice(0, 10);
      manualMinutes[key] = (manualMinutes[key] ?? 0) + item.minutes;
      addSeconds(key, item.minutes * 60);
    }
    return json({ user: staffView(user), today, startKey, entries: [...entries.values()], manualMinutes, metrics, excludedSessions });
  } catch (error) {
    console.error("[attendance] Could not load diary", error);
    return json({ error: "Could not load attendance." }, 503);
  }
}
