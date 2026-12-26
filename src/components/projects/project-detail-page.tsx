"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FolderKanban, ReceiptText } from "lucide-react";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { ProjectDetailsPanel } from "@/components/projects/project-details-panel";
import { ProjectWorkspace, type ProjectTaskProgress } from "@/components/projects/project-workspace";
import { ProjectWorkDiary } from "@/components/projects/project-work-diary";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { trailingNumericId } from "@/features/projects/project-routing";
import type { ProjectWorkDiarySummary } from "@/components/work-diary/types";
import { ProjectPageSkeleton } from "@/components/projects/project-page-skeleton";
import { ProjectReviewActions } from "@/components/projects/project-review-actions";

export function ProjectDetailPage({ projectId, canEditWorkDiary }: { projectId: string; canEditWorkDiary: boolean }) {
  const [project, setProject] = useState<WorkspaceRecord | null>(null);
  const [progress, setProgress] = useState<ProjectTaskProgress | null>(null);
  const [workDiarySummary, setWorkDiarySummary] = useState<ProjectWorkDiarySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const handleWorkDiarySummary = useCallback((summary: ProjectWorkDiarySummary) => setWorkDiarySummary(summary), []);

  useEffect(() => {
    let cancelled = false;
    void dashboardFetch("/api/workspace-records/projects?scope=detail", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load this project.");
        const projectNumber = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId) ? null : trailingNumericId(projectId);
        const match = result.records?.find((record) => record.id === projectId || record.data.projectSlug === projectId || (projectNumber !== null && Number(record.data.projectNumber) === projectNumber)) ?? null;
        if (!match) throw new Error("This project could not be found or you do not have access to it.");
        if (!cancelled) setProject({ ...match, data: { ...match.data, description: sanitizeRichHtml(match.data.description ?? "") } });
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this project."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [projectId]);

  if (loading) return <ProjectPageSkeleton />;
  if (!project) return <section className="rounded-md border border-border bg-white p-6 shadow-sm"><p role="alert" className="text-sm text-rose-700">{error || "This project is unavailable."}</p></section>;

  const data = project.data;
  const percent = progress?.total ? Math.round(progress.completed / progress.total * 100) : null;
  return <WorkspacePageLayout
    className="project-detail-layout"
    icon={<FolderKanban size={18} />}
    title={project.title}
    description={<>{data.clientId ? <Link href={`/clients/${encodeURIComponent(data.clientId)}`} className="font-medium text-primary underline-offset-4 hover:underline">{data.clientName}</Link> : data.clientName}{data.serviceType ? ` · ${data.serviceType}` : ""}</>}
    headerAction={<div className="flex items-center gap-2.5 whitespace-nowrap" title={progress ? `${progress.completed} of ${progress.total} visible planned tasks completed` : "Task progress loading"}>
      <span className="text-xs font-semibold text-slate-600">Progress</span>
      {percent !== null && <div role="progressbar" aria-label="Completed visible planned tasks" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 sm:w-24"><div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} /></div>}
      <span className="text-xs font-bold tabular-nums text-primary">{percent === null ? "—" : `${percent}%`}</span>
    </div>}
    leftPanelClassName="flex min-h-[520px] flex-col lg:min-h-[720px]"
    rightPanelLabel="Project details"
    rightPanelBreakpoint="xl"
    leftPanel={<>
      <section aria-labelledby="project-workspace-heading" className="min-w-0 min-h-[320px] flex-1"><ProjectWorkspace projectId={project.id} onProgressChange={setProgress} canWork={data.canWork === "true"} /></section>
      {data.canWork === "true" && <section aria-label="Project work diary" className="min-w-0 border-t border-slate-200 pt-5"><ProjectWorkDiary projectId={project.id} projectStartDate={data.startDate} canEditManual={canEditWorkDiary} onSummaryChange={handleWorkDiarySummary} /></section>}
    </>}
    rightPanel={<><ProjectDetailsPanel project={project} workDiarySummary={workDiarySummary} editHref={canEditWorkDiary ? `/projects/${encodeURIComponent(data.projectSlug || project.id)}/edit` : undefined} />{canEditWorkDiary && data.budgetType.toLowerCase() !== "no budget" && <Link href={`/invoices/new?projectId=${encodeURIComponent(project.id)}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><ReceiptText size={15}/>Generate invoice</Link>}{project.status === "In Review" && <ProjectReviewActions projectId={project.id} admin={canEditWorkDiary}/>}</>}
  />;
}
