import { TaskCreateForm } from "@/components/tasks/task-create-form";

export const metadata = { title: "Edit Task" };

export default async function EditTaskPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  return <TaskCreateForm taskId={taskId} />;
}
