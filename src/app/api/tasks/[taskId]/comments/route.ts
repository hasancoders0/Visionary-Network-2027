import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type Context = { params: Promise<{ taskId: string }> };
const commentAuthorSelect = { id: true, email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } }, clientProfile: { select: { fullName: true } } } as const;
const formatComment = <T extends { author: { id: string; email: string | null; adminProfile?: { name: string | null } | null; employeeProfile?: { name: string | null } | null; salespersonProfile?: { name: string | null } | null; clientProfile?: { fullName: string } | null } }>(comment: T) => ({ ...comment, author: { id: comment.author.id, email: comment.author.email, name: comment.author.adminProfile?.name ?? comment.author.employeeProfile?.name ?? comment.author.salespersonProfile?.name ?? comment.author.clientProfile?.fullName ?? comment.author.email ?? "User" } });

async function getTaskAccess(taskId: string, userId: string, role: string) {
  const prisma = getPrismaClient();
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, assigneeUserId: true, assigneeClientId: true, assignments: { select: { userId: true } }, project: { select: { clientId: true } } },
  });
  if (!task) return { task: null, allowed: false };
  const client = role === "CLIENT" ? await prisma.clientProfile.findUnique({ where: { userId }, select: { id: true } }) : null;
  const allowed = role === "ADMIN"
    || ((role === "EMPLOYEE" || role === "SALESPERSON") && (task.assigneeUserId === userId || task.assignments.some((assignment) => assignment.userId === userId)))
    || Boolean(client && (task.assigneeClientId === client.id || task.project?.clientId === client.id));
  return { task, allowed };
}

export async function GET(_request: Request, context: Context) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view comments." }, { status: 401 });
    const { taskId } = await context.params;
    const access = await getTaskAccess(taskId, user.id, user.role);
    if (!access.task) return NextResponse.json({ error: "This task could not be found." }, { status: 404 });
    if (!access.allowed) return NextResponse.json({ error: "You do not have access to this task." }, { status: 403 });
    const comments = await getPrismaClient().taskComment.findMany({
      where: { taskId }, orderBy: { createdAt: "asc" },
      include: { author: { select: commentAuthorSelect } },
    });
    return NextResponse.json({ comments: comments.map(formatComment) });
  } catch (error) {
    console.error("[task-comments] Could not load comments:", error);
    return NextResponse.json({ error: "Could not load comments." }, { status: 503 });
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to add a comment." }, { status: 401 });
    const { taskId } = await context.params;
    const access = await getTaskAccess(taskId, user.id, user.role);
    if (!access.task) return NextResponse.json({ error: "This task could not be found." }, { status: 404 });
    if (!access.allowed) return NextResponse.json({ error: "You do not have access to this task." }, { status: 403 });
    const body = await request.json() as { body?: unknown };
    const text = typeof body.body === "string" ? body.body.trim() : "";
    if (!text || text.length > 5000) return NextResponse.json({ error: "Write a comment of 1 to 5,000 characters." }, { status: 400 });
    const comment = await getPrismaClient().taskComment.create({
      data: { taskId, authorId: user.id, body: text },
      include: { author: { select: commentAuthorSelect } },
    });
    return NextResponse.json({ comment: formatComment(comment) }, { status: 201 });
  } catch (error) {
    console.error("[task-comments] Could not add comment:", error);
    return NextResponse.json({ error: "Could not save this comment." }, { status: 503 });
  }
}
