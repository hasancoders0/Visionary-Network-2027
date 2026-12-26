import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { WorkspaceRecordsPage } from "@/components/dashboard/workspace-records";

export const metadata = { title: "My Taskboard" };
export default async function MyTaskboardPage() {
  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") notFound();
  return <WorkspaceRecordsPage module="tasks" personalTasks/>;
}
