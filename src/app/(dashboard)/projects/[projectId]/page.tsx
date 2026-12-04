import { ProjectDetailPage } from "@/components/projects/project-detail-page";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Project details" };

type ProjectPageProps = { params: Promise<{ projectId: string }> };

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = await params;
  const user = await getAuthenticatedUser();
  return <ProjectDetailPage projectId={projectId} canEditWorkDiary={user?.role === "ADMIN"} />;
}
