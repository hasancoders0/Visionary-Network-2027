import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { ProjectDetailsPanel } from "@/components/projects/project-details-panel";

export function ProjectDirectoryPreview({ project }: { project?: WorkspaceRecord }) {
  if (!project) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a project to preview its details.</div>;

  return <ProjectDetailsPanel project={project} showViewProjectButton />;
}
