import Link from "next/link";
import { ExternalLink, Link2, Pencil, Users } from "lucide-react";
import { sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { ProjectCountdownTimer } from "@/components/projects/project-countdown-timer";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import type { ProjectWorkDiarySummary } from "@/components/work-diary/types";
import { isHttpUrl, parseProjectAssets, parseProjectTeam } from "@/features/projects/project-display-data";
import { billingTermsSchema, projectBillingLabels, type ProjectBillingType } from "@/features/billing/types";

function Detail({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</p></div>;
}

function formatWorkTime(seconds?: number) {
  if (seconds === undefined) return "—";
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function ProjectDetailsPanel({ project, showViewProjectButton = false, editHref, workDiarySummary, compactBrief = false, showBrief = true }: { project: WorkspaceRecord; showViewProjectButton?: boolean; editHref?: string; workDiarySummary?: ProjectWorkDiarySummary | null; compactBrief?: boolean; showBrief?: boolean }) {
  const { data } = project;
  const internal = data.workType === "INTERNAL" || data.budgetType === "No budget";
  const teamMembers = parseProjectTeam(data.teamMembers);
  const assets = parseProjectAssets(data.assets);
  const githubUrl = isHttpUrl(data.githubUrl) ? data.githubUrl : "";
  const billingType = data.billingType && data.billingType in projectBillingLabels ? data.billingType as ProjectBillingType : null;
  const unit = billingType === "HOURLY" ? " / hour" : billingType === "MONTHLY" ? " / month" : billingType === "WEEKLY" ? " / week" : "";
  const budget = data.budget ? `${data.budget} ${data.currency ?? ""}`.trim() + unit : "No budget set";
  const terms = (() => {
    try { const result = billingTermsSchema.safeParse(JSON.parse(data.billingTerms || "null")); return result.success ? result.data : null; }
    catch { return null; }
  })();
  const projectHref = `/projects/${encodeURIComponent(data.projectSlug || project.id)}`;

  return <div className="flex min-w-0 flex-col">
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <h2 className="text-sm font-bold text-slate-900">Project status</h2>
        <span className="whitespace-nowrap rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{project.status}</span>
      </div>
      <ProjectCountdownTimer
        startDate={data.startDate}
        completionDate={data.completionDate}
        completedAt={data.completedAt}
        status={project.status}
        showTimezone={!showViewProjectButton}
        headerAction={showViewProjectButton ? <Link href={projectHref} aria-label="Open project" title="Open project" className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><ExternalLink size={15} /></Link> : undefined}
        trailingAction={editHref ? <Link href={editHref} aria-label="Edit project dates" title="Edit project dates" className="inline-flex size-9 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={15} /></Link> : undefined}
      />

      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Detail label="Start date" value={data.startDate} />
        <Detail label="Complete date" value={data.completionDate} />
        <Detail label="Project type" value={internal ? "Internal Work" : "Client Work"} />
        {!internal && data.budgetType && <Detail label="Billing type" value={billingType ? projectBillingLabels[billingType] : data.budgetType} />}
        {!internal && data.budgetType && <Detail label="Budget" value={budget} />}
      </div>
      {!internal && terms && billingType && billingType !== "NONE" && <div className="space-y-3 border-t border-slate-200 pt-5">
        <h2 className="text-sm font-bold text-slate-900">Billing information</h2>
        {terms.reportedReceived && <Detail label="Reported received" value={`${data.currency} ${terms.reportedReceived}`}/>}
        {billingType === "FULL" && <Detail label="Payment timing" value={terms.schedule === "UPFRONT" ? "Upfront" : "On completion"}/>}
        {billingType === "MILESTONE" && terms.milestones?.map((m, i) => <div key={i} className="rounded-md bg-slate-50 p-3 text-xs">
          <p className="font-semibold">{m.name} · {data.currency} {m.amount}</p>
          <p className="mt-1 text-slate-500">{[m.status?.replaceAll("_", " "), m.due].filter(Boolean).join(" · ")}</p>
        </div>)}
        {terms.notes && <Detail label="Billing notes" value={terms.notes}/>}
      </div>}

      {workDiarySummary !== undefined && <div className="border-t border-slate-200 pt-5">
        <h2 className="text-sm font-bold text-slate-900">Project work time</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          {[["Since start", workDiarySummary?.totalWorkSeconds], ["Today", workDiarySummary?.todaySeconds], ["This week", workDiarySummary?.thisWeekSeconds], ["Last week", workDiarySummary?.lastWeekSeconds]].map(([label, seconds]) => <div key={String(label)} className="rounded-md bg-slate-50 p-3"><dt className="text-[10px] font-bold uppercase tracking-[.1em] text-slate-400">{label}</dt><dd className="mt-1 text-sm font-bold tabular-nums text-slate-900">{formatWorkTime(typeof seconds === "number" ? seconds : undefined)}</dd></div>)}
        </dl>
      </div>}

      <div className="border-t border-slate-200 pt-5">
        <div className="flex items-center gap-2"><Users size={15} className="text-primary" /><h2 className="text-sm font-bold text-slate-900">Team members</h2></div>
        {teamMembers.length ? <ul className="mt-2 space-y-2">{teamMembers.map((member, index) => <li key={member.id || `${member.name}-${index}`} className="flex items-center justify-between gap-3 py-1"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{member.name}</p>{(member.title || member.role) && <p className="mt-0.5 truncate text-xs text-slate-500">{[member.title, member.role].filter(Boolean).join(" · ")}</p>}</div>{member.id && <Link href={`/team-management/${encodeURIComponent(member.id)}`} className="shrink-0 text-xs font-semibold text-primary underline-offset-4 hover:underline">Preview</Link>}</li>)}</ul> : <p className="mt-2 text-xs text-slate-500">No team members assigned.</p>}
      </div>

      {showBrief && data.description && <div className="border-t border-slate-200 pt-5"><h2 className="text-sm font-bold text-slate-900">Project brief</h2><div className={compactBrief ? "mt-3 line-clamp-3 break-words text-sm leading-5 text-slate-700 [&_p]:m-0 [&_img]:hidden" : "prose prose-sm mt-3 max-w-none break-words text-slate-700"} dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.description) }} /></div>}

      <div className="border-t border-slate-200 pt-5">
        <div className="flex items-center gap-2"><Link2 size={15} className="text-primary" /><h2 className="text-sm font-bold text-slate-900">Project assets</h2></div>
        {githubUrl || assets.length ? <div className="mt-2 flex flex-col gap-2">{githubUrl && <a href={githubUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center justify-between gap-2 text-xs font-medium text-primary underline-offset-4 hover:underline"><span>Git repository</span><ExternalLink size={12} /></a>}{assets.map((asset, index) => <a key={`${asset.url}-${index}`} href={asset.url} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center justify-between gap-2 text-xs font-medium text-primary underline-offset-4 hover:underline"><span className="truncate">{asset.label || `Project asset ${index + 1}`}</span><ExternalLink size={12} className="shrink-0" /></a>)}</div> : <p className="mt-2 text-xs text-slate-500">No project links added.</p>}
      </div>
    </div>

    {showViewProjectButton && <div className="mt-auto border-t border-slate-200 pt-5"><Link href={projectHref} className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover">View project</Link></div>}
    {editHref && <div className="mt-auto border-t border-slate-200 pt-5"><Link href={editHref} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={15}/>{project.status === "In Review" ? "Review and approve" : "Edit project"}</Link></div>}
  </div>;
}
