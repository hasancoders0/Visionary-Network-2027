import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/projects/project-form";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Edit Project" };

export default async function EditProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") notFound();
  const { projectId } = await params;
  return <ProjectForm projectId={projectId} />;
}
