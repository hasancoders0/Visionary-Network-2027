import { UserRound } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

function Bone({ className = "" }: { className?: string }) {
  return <div className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`}/>;
}

function Rows({ count }: { count: number }) {
  return <div className="mt-5 grid gap-x-5 gap-y-5 sm:grid-cols-2">
    {Array.from({ length: count }, (_, i) => <div key={i} className="space-y-2">
      <Bone className="h-3 w-24"/><Bone className="h-4 w-2/3"/>
    </div>)}
  </div>;
}

export function ProfilePageSkeleton() {
  return <div className="workspace-directory-layout w-full" role="status" aria-label="Loading profile" aria-busy="true">
    <span className="sr-only">Loading profile…</span>
    <div aria-hidden="true">
      <WorkspacePageLayout icon={<UserRound size={20}/>} title={<Bone className="h-6 w-28"/>}
        description={<Bone className="h-4 w-64 max-w-full"/>} headerAction={<Bone className="h-10 w-28"/>}
        leftPanel={<div className="space-y-6">
          <section><Bone className="h-5 w-36"/><Rows count={5}/></section>
          <section className="border-t border-slate-200 pt-6"><Bone className="h-5 w-52"/><Rows count={5}/></section>
          <section className="border-t border-slate-200 pt-6"><Bone className="h-5 w-28"/><Rows count={3}/></section>
        </div>}
        rightPanel={<div className="space-y-6">
          <section><Bone className="h-5 w-24"/><Bone className="mt-4 size-20 rounded-full"/></section>
          <section className="border-t border-slate-200 pt-6"><Bone className="h-5 w-36"/><Bone className="mt-4 h-3 w-24"/><Bone className="mt-2 h-4 w-16"/></section>
          <section className="border-t border-slate-200 pt-6"><Bone className="h-5 w-32"/><Bone className="mt-4 h-10 w-44 max-w-full"/></section>
        </div>}
      />
    </div>
  </div>;
}
