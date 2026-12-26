import { FolderKanban } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

function Bone({ className = "" }: { className?: string }) {
  return <div className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`} />;
}

export function TaskPageSkeleton() {
  return <div className="project-detail-layout w-full" role="status" aria-label="Loading task" aria-busy="true">
    <span className="sr-only">Loading task…</span>
    <div aria-hidden="true">
      <WorkspacePageLayout
        icon={<FolderKanban size={18} />}
        title={<Bone className="h-6 w-48 max-w-full" />}
        description={<Bone className="h-4 w-56 max-w-full" />}
        headerAction={<Bone className="h-7 w-20" />}
        leftPanelClassName="min-h-[520px]"
        rightPanelLabel="Project details"
        rightPanelBreakpoint="xl"
        leftPanel={<div className="space-y-6">
          <div className="space-y-2"><Bone className="h-3 w-10" /><Bone className="h-10 w-full" /></div>
          <div className="space-y-2">
            <Bone className="h-3 w-14" />
            <div className="overflow-hidden rounded-md border border-slate-200">
              <div className="flex gap-3 border-b border-slate-200 bg-slate-50 p-3">
                {Array.from({ length: 6 }, (_, index) => <Bone key={index} className="h-5 w-5" />)}
              </div>
              <div className="min-h-[220px] space-y-3 p-5"><Bone className="h-4 w-56 max-w-full" /><Bone className="h-4 w-40" /></div>
              <div className="border-t border-slate-200 bg-slate-50 p-3"><Bone className="h-3 w-48 max-w-full" /></div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {Array.from({ length: 4 }, (_, index) => <Bone key={index} className="h-9 w-24" />)}
            <Bone className="ml-auto h-9 w-28" />
          </div>
          <div className="space-y-3 border-t border-slate-200 pt-5"><Bone className="h-4 w-20" /><Bone className="h-20 w-full" /></div>
        </div>}
        rightPanel={<div className="space-y-6">
          <div className="flex items-center justify-between"><Bone className="h-4 w-24" /><Bone className="h-6 w-20" /></div>
          {[0, 1, 2, 3].map((section) => <div key={section} className="space-y-3 border-t border-slate-200 pt-5">
            <Bone className="h-4 w-32" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-3/4" />
            {section === 1 && <div className="grid grid-cols-2 gap-3"><Bone className="h-9" /><Bone className="h-9" /></div>}
          </div>)}
        </div>}
      />
    </div>
  </div>;
}
