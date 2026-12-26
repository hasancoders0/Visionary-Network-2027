import { BriefcaseBusiness, Users } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

function Bone({ className = "" }: { className?: string }) {
  return <div className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`} />;
}

export function CmsPageSkeleton({ mode = "directory", team = false }: { mode?: "directory" | "form"; team?: boolean }) {
  return <div className="project-detail-layout w-full" role="status" aria-label="Loading workspace page" aria-busy="true">
    <span className="sr-only">Loading workspace page…</span>
    <div aria-hidden="true"><WorkspacePageLayout icon={team ? <Users size={18}/> : <BriefcaseBusiness size={18}/>}
      title={<Bone className="h-6 w-44 max-w-full"/>} description={mode === "directory" ? <Bone className="h-4 w-60 max-w-full"/> : undefined}
      headerAction={<Bone className="h-9 w-28"/>} rightPanelBreakpoint={mode === "form" ? "lg" : "xl"}
      leftPanelClassName="min-h-[520px] lg:min-h-[720px]" rightPanelLabel="Page details"
      leftPanel={mode === "form" ? <div className="space-y-8">
        <div className="space-y-3 border-b border-slate-200 pb-7"><Bone className="h-5 w-32"/><Bone className="h-3 w-20"/><Bone className="h-10 w-full"/><Bone className="h-3 w-24"/><Bone className="h-20 w-full"/></div>
        <div className="space-y-4"><Bone className="h-5 w-40"/><div className="rounded-md border border-slate-200"><div className="flex gap-2 bg-slate-50 p-3">{[0,1,2,3,4,5].map(i => <Bone key={i} className="h-5 w-5"/>)}</div><div className="space-y-3 p-5"><Bone className="h-4 w-48"/><Bone className="h-3 w-full"/><Bone className="h-3 w-3/4"/><div className="h-40"/></div></div></div>
      </div> : <div className="space-y-5"><div className="flex justify-between"><Bone className="h-5 w-32"/><Bone className="h-10 w-48"/></div><div className="border border-slate-200"><Bone className="h-9 w-full"/>{[0,1,2,3,4].map(i => <div key={i} className="flex justify-between border-t border-slate-100 p-4"><Bone className="h-4 w-2/5"/><Bone className="h-4 w-16"/></div>)}</div></div>}
      rightPanel={<div className="space-y-6">{[0,1,2,3].map(i => <div key={i} className="space-y-3 border-b border-slate-200 pb-5"><Bone className="h-4 w-28"/><Bone className={mode === "form" ? "h-10 w-full" : "h-3 w-full"}/><Bone className="h-3 w-3/4"/></div>)}</div>}/></div>
  </div>;
}
