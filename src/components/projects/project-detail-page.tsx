"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown, ClipboardList, FileText, FolderKanban, ReceiptText, Timer } from "lucide-react";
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

function ProjectAccordionSection({ title, icon, open, onToggle, children }: { title: string; icon: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return <section className="overflow-hidden rounded-lg border border-slate-200">
    <h2>
      <button id={`${id}-trigger`} type="button" aria-expanded={open} aria-controls={`${id}-panel`} onClick={onToggle}
        className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/20 ${open ? "bg-blue-50/70 text-slate-900" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white text-primary ring-1 ring-slate-200">{icon}</span>
        <span className="flex-1 text-sm font-bold">{title}</span>
        <ChevronDown size={17} aria-hidden="true" className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </h2>
    <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-trigger`} hidden={!open} className="border-t border-slate-200 p-4">
      {children}
    </div>
  </section>;
}

export function ProjectDetailPage({ projectId, canEditWorkDiary }: { projectId: string; canEditWorkDiary: boolean }) {
  const [view, setView] = useState<"tasks" | "brief" | "diary" | null>("tasks");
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
    leftPanel={<div className="space-y-3">
      <ProjectAccordionSection title="Project Task" icon={<ClipboardList size={16}/>} open={view === "tasks"} onToggle={() => setView(view === "tasks" ? null : "tasks")}>
        <ProjectWorkspace projectId={project.id} onProgressChange={setProgress} canWork={data.canWork === "true"} />
      </ProjectAccordionSection>
      <ProjectAccordionSection title="Project Brief" icon={<FileText size={16}/>} open={view === "brief"} onToggle={() => setView(view === "brief" ? null : "brief")}>
        {data.description ? <div className="prose prose-sm max-w-none break-words text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.description) }} /> : <p className="text-sm text-slate-500">No project brief added.</p>}
      </ProjectAccordionSection>
      {data.canWork === "true" && <ProjectAccordionSection title="Work Diary" icon={<Timer size={16}/>} open={view === "diary"} onToggle={() => setView(view === "diary" ? null : "diary")}>
        <ProjectWorkDiary projectId={project.id} projectStartDate={data.startDate} canEditManual={canEditWorkDiary} onSummaryChange={handleWorkDiarySummary} />
      </ProjectAccordionSection>}
    </div>}
    rightPanel={<><ProjectDetailsPanel project={project} showBrief={false} workDiarySummary={workDiarySummary} editHref={canEditWorkDiary ? `/projects/${encodeURIComponent(data.projectSlug || project.id)}/edit` : undefined} />{canEditWorkDiary && data.budgetType.toLowerCase() !== "no budget" && <Link href={`/invoices/new?projectId=${encodeURIComponent(project.id)}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><ReceiptText size={15}/>Generate invoice</Link>}{project.status === "In Review" && <ProjectReviewActions projectId={project.id} admin={canEditWorkDiary}/>}</>}
  />;
}
