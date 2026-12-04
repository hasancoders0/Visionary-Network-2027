import { notFound } from "next/navigation";
import { TaskCreateForm } from "@/components/tasks/task-create-form";
import { getPrismaClient } from "@/lib/database/prisma";
import { trailingNumericId } from "@/features/projects/project-routing";

export const metadata = { title: "Edit project task" };

export default async function ProjectTaskPage({ params }: { params: Promise<{ projectId: string; taskSlug: string }> }) {
  const { projectId, taskSlug } = await params;
  const projectNumber = trailingNumericId(projectId);
  const taskNumber = trailingNumericId(taskSlug);
  if (!projectNumber || !taskNumber) notFound();

  const prisma = getPrismaClient();
  const project = await prisma.project.findUnique({ where: { projectNumber }, select: { id: true } });
  if (!project) notFound();
  const task = await prisma.task.findFirst({ where: { projectId: project.id, projectTaskNumber: taskNumber }, select: { id: true } });
  if (!task) notFound();

  return <TaskCreateForm taskId={task.id} />;
}
