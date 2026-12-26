import { BriefcaseBusiness, FolderKanban, TrendingUp } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

function Bone({ className = "" }: { className?: string }) {
  return <div className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`} />;
}

function DetailsPanel() {
  return <div className="space-y-6">
    <div className="flex items-center justify-between border-b border-slate-200 pb-4"><Bone className="h-4 w-24" /><Bone className="h-6 w-20" /></div>
    <div className="space-y-3 border-b border-slate-200 pb-5"><Bone className="h-4 w-32" /><Bone className="h-3 w-full" /><Bone className="h-3 w-3/4" /></div>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{Array.from({ length: 3 }, (_, i) => <div key={i} className="space-y-2"><Bone className="h-3 w-20" /><Bone className="h-4 w-24" /></div>)}</div>
    {[0, 1, 2].map((section) => <div key={section} className="space-y-3 border-t border-slate-200 pt-5">
      <Bone className="h-4 w-28" />
      {[0, 1].map((row) => <div key={row} className="space-y-2"><Bone className="h-3 w-full" /><Bone className="h-3 w-2/3" /></div>)}
    </div>)}
  </div>;
}

function FormPanel() {
  return <div className="space-y-6">
    {[0, 1, 2].map((section) => <div key={section} className="border-b border-slate-200 pb-8">
      <div className="flex items-start gap-3"><Bone className="h-8 w-8 shrink-0" /><div className="space-y-2"><Bone className="h-4 w-36" /><Bone className="h-3 w-56 max-w-full" /></div></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{Array.from({ length: section === 1 ? 6 : 4 }, (_, i) => <div key={i} className="space-y-2"><Bone className="h-3 w-24" /><Bone className="h-10 w-full" /></div>)}</div>
    </div>)}
    <Bone className="h-40 w-full" />
  </div>;
}

function ProjectPanel() {
  return <div className="space-y-6">
    <div className="flex items-center justify-between"><Bone className="h-5 w-28" /><Bone className="h-3 w-14" /></div>
    <div className="flex justify-end gap-2"><Bone className="h-10 w-10" /><Bone className="h-10 w-48" /></div>
    <div className="border border-slate-200">
      <div className="flex gap-6 bg-slate-50 p-4">{[0, 1, 2, 3].map((i) => <Bone key={i} className="h-3 w-16" />)}</div>
      {[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center justify-between gap-3 border-t border-slate-100 p-4"><Bone className="h-4 w-2/5" /><Bone className="h-4 w-16" /><Bone className="h-4 w-16" /></div>)}
    </div>
    <div className="space-y-4 border-t border-slate-200 pt-5"><Bone className="h-5 w-28" /><Bone className="h-20 w-full" /></div>
  </div>;
}

export function ProjectPageSkeleton({ mode = "details", subject = "project" }: { mode?: "details" | "form"; subject?: string }) {
  return <div className="project-detail-layout w-full" role="status" aria-label={"Loading " + subject} aria-busy="true">
    <span className="sr-only">Loading {subject}…</span>
    <div aria-hidden="true">
      <WorkspacePageLayout
        icon={subject === "opportunity" ? <TrendingUp size={18}/> : mode === "form" ? <BriefcaseBusiness size={18} /> : <FolderKanban size={18} />}
        title={<Bone className="h-6 w-52 max-w-full" />}
        description={<Bone className="h-4 w-60 max-w-full" />}
        headerAction={<Bone className="h-7 w-24" />}
        leftPanelClassName={mode === "form" ? "min-h-[520px] lg:min-h-[720px]" : "flex min-h-[520px] flex-col lg:min-h-[720px]"}
        rightPanelBreakpoint={mode === "details" ? "xl" : "lg"}
        rightPanelLabel={mode === "form" ? "Project preview" : "Project details"}
        leftPanel={mode === "form" ? <FormPanel /> : <ProjectPanel />}
        rightPanel={<DetailsPanel />}
      />
    </div>
  </div>;
}
