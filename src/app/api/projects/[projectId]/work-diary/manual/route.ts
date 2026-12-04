import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return Response.json({ error: "Please sign in to save manual hours." }, { status: 401 });
    if (user.role !== "ADMIN") return Response.json({ error: "Only an admin can add manual project hours." }, { status: 403 });
    const { projectId } = await context.params;
    const body = await request.json() as { date?: unknown; minutes?: unknown };
    if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !Number.isInteger(body.minutes) || typeof body.minutes !== "number" || body.minutes < 0 || body.minutes > 1440) {
      return Response.json({ error: "Enter a valid date and a time from 0 to 24 hours." }, { status: 400 });
    }
    const date = new Date(`${body.date}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== body.date) return Response.json({ error: "Enter a valid work date." }, { status: 400 });
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (body.date >= today) return Response.json({ error: "Manual hours can only be added to a past date." }, { status: 400 });

    const prisma = getPrismaClient();
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true, startDate: true } });
    if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
    if (project.startDate && date < project.startDate) return Response.json({ error: "Manual hours cannot be earlier than the project start date." }, { status: 400 });

    const entry = await prisma.projectManualWorkEntry.upsert({
      where: { projectId_date: { projectId, date } },
      update: { minutes: body.minutes, updatedById: user.id },
      create: { projectId, date, minutes: body.minutes, createdById: user.id, updatedById: user.id },
      select: { date: true, minutes: true },
    });
    return Response.json({ date: entry.date.toISOString().slice(0, 10), minutes: entry.minutes }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[work-diary/manual] Could not save manual time:", error);
    return Response.json({ error: "Could not save manual project hours." }, { status: 503 });
  }
}
