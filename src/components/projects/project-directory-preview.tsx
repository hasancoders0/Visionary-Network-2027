"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState } from "react";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { ProjectDetailsPanel } from "@/components/projects/project-details-panel";
import { ProjectReviewActions } from "@/components/projects/project-review-actions";
import type { ProjectWorkDiarySummary } from "@/components/work-diary/types";

export function ProjectDirectoryPreview({ project, showViewActions = true }: { project?: WorkspaceRecord; showViewActions?: boolean }) {
  if (!project) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select a project to preview its details.</div>;

  return <ProjectPreviewWithTime key={project.id} project={project} showViewActions={showViewActions} />;
}

function ProjectPreviewWithTime({ project, showViewActions }: { project: WorkspaceRecord; showViewActions: boolean }) {
  const [summary, setSummary] = useState<ProjectWorkDiarySummary | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch(`/api/projects/${encodeURIComponent(project.id)}/work-diary?summary=1`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json() as { summary?: ProjectWorkDiarySummary };
        if (!controller.signal.aborted && result.summary) setSummary(result.summary);
      })
      .catch(() => { /* Keep unavailable values visible if the request fails. */ });
    return () => controller.abort();
  }, [project.id]);
  return <>
    <ProjectDetailsPanel project={project} showViewProjectButton={showViewActions} workDiarySummary={summary} compactBrief />
    {!showViewActions && project.status === "In Review" && <ProjectReviewActions projectId={project.id} admin={false} />}
  </>;
}
