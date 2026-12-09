import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";

type RouteContext = { params: Promise<{ projectId: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return extensionCorsJson(request, { error: "Please sign in to edit work time." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    if (user.role !== "ADMIN") return extensionCorsJson(request, { error: "Only admins can edit work diary time." }, { status: 403 });

    const { projectId } = await context.params;
    const body = await request.json() as { userId?: unknown; date?: unknown; minutes?: unknown };
    if (!UUID.test(projectId) || typeof body.userId !== "string" || !UUID.test(body.userId) || typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !Number.isInteger(body.minutes) || (body.minutes as number) < 0 || (body.minutes as number) > 24 * 60) {
      return extensionCorsJson(request, { error: "Provide a worker, valid date, and time between 0 and 24 hours." }, { status: 400 });
    }
    const date = new Date(`${body.date}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== body.date) return extensionCorsJson(request, { error: "Choose a valid diary date." }, { status: 400 });

    const prisma = getPrismaClient();
    const [project, worker] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId }, select: { id: true } }),
      prisma.user.findUnique({ where: { id: body.userId }, select: { id: true, role: true } }),
    ]);
    if (!project) return extensionCorsJson(request, { error: "Project not found." }, { status: 404 });
    if (!worker || worker.role === "CLIENT") return extensionCorsJson(request, { error: "Choose a project worker." }, { status: 400 });

    const minutes = body.minutes as number;
    await prisma.$transaction(async (transaction) => {
      const unique = { projectId_userId_date: { projectId, userId: worker.id, date } };
      const existing = await transaction.projectWorkerManualWorkEntry.findUnique({ where: unique, select: { id: true, minutes: true } });
      const differenceSeconds = (minutes - (existing?.minutes ?? 0)) * 60;
      if (minutes === 0) {
        if (existing) await transaction.projectWorkerManualWorkEntry.delete({ where: { id: existing.id } });
      } else {
        await transaction.projectWorkerManualWorkEntry.upsert({
          where: unique,
          create: { projectId, userId: worker.id, date, minutes, createdById: user.id, updatedById: user.id },
          update: { minutes, updatedById: user.id },
        });
      }

      if (differenceSeconds !== 0) {
        await transaction.project.update({ where: { id: projectId }, data: { totalWorkSeconds: { increment: differenceSeconds } } });
        const totals = await transaction.projectWorkerWorkTotal.findUnique({ where: { projectId_userId: { projectId, userId: worker.id } }, select: { totalWorkSeconds: true } });
        const nextTotal = (totals?.totalWorkSeconds ?? 0) + differenceSeconds;
        if (nextTotal <= 0) {
          if (totals) await transaction.projectWorkerWorkTotal.delete({ where: { projectId_userId: { projectId, userId: worker.id } } });
        } else {
          await transaction.projectWorkerWorkTotal.upsert({
            where: { projectId_userId: { projectId, userId: worker.id } },
            create: { projectId, userId: worker.id, totalWorkSeconds: nextTotal },
            update: { totalWorkSeconds: { increment: differenceSeconds } },
          });
        }
      }
    });

    return extensionCorsJson(request, { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[projects/work-diary/manual] Could not save worker time:", error);
    return extensionCorsJson(request, { error: "Could not save this worker’s manual time." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
