import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type Context = { params: Promise<{ taskId: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to find duplicate tasks." }, { status: 401 });
    const { taskId } = await context.params;
    const prisma = getPrismaClient();
    const current = await prisma.task.findUnique({ where: { id: taskId }, select: { id: true, projectId: true, assigneeUserId: true, assignments: { select: { userId: true } }, project: { select: { clientId: true, teamMemberIds: true } } } });
    if (!current?.projectId || !current.project) return NextResponse.json({ error: "This task is not connected to a project." }, { status: 404 });
    const client = user.role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
    const allowed = user.role === "ADMIN"
      || ((user.role === "EMPLOYEE" || user.role === "SALESPERSON") && (current.assigneeUserId === user.id || current.assignments.some((assignment) => assignment.userId === user.id)))
      || Boolean(client && client.id === current.project.clientId);
    if (!allowed) return NextResponse.json({ error: "You do not have access to this project." }, { status: 403 });
    const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    const selectedId = new URL(request.url).searchParams.get("selectedId") ?? "";
    const numberQuery = Number(query.replace(/^#/, ""));
    const candidates = await prisma.task.findMany({
      where: { projectId: current.projectId, id: { not: current.id }, ...(query ? { OR: [{ title: { contains: query.replace(/^#/, ""), mode: "insensitive" as const } }, ...(Number.isInteger(numberQuery) && numberQuery > 0 ? [{ projectTaskNumber: numberQuery }] : [])] } : {}) },
      select: { id: true, title: true, projectTaskNumber: true, status: true },
      orderBy: { projectTaskNumber: "asc" }, take: 50,
    });
    if (selectedId && selectedId !== current.id && !candidates.some((candidate) => candidate.id === selectedId)) {
      const selected = await prisma.task.findFirst({ where: { id: selectedId, projectId: current.projectId }, select: { id: true, title: true, projectTaskNumber: true, status: true } });
      if (selected) candidates.unshift(selected);
    }
    return NextResponse.json({ tasks: candidates });
  } catch (error) {
    console.error("[task-duplicates] Could not load project tasks:", error);
    return NextResponse.json({ error: "Could not search this project's tasks." }, { status: 503 });
  }
}
