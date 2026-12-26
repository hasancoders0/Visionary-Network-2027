function Bone({ className }: { className: string }) {
  return <div className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`}/>;
}
export default function Loading() {
  return <div className="workspace-directory-layout space-y-6" role="status" aria-label="Loading dashboard" aria-busy="true">
    <span className="sr-only">Loading dashboard…</span>
    <div aria-hidden="true" className="space-y-6">
      <div className="space-y-3 rounded-lg border border-border bg-white p-6"><Bone className="h-3 w-32"/><Bone className="h-8 w-72 max-w-full"/><Bone className="h-4 w-48"/></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map(i =>
        <div key={i} className="space-y-3 rounded-lg border border-border bg-white p-5"><Bone className="size-10"/><Bone className="h-4 w-24"/><Bone className="h-8 w-16"/></div>)}</div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">{[0, 1].map(i =>
        <div key={i} className="space-y-5 rounded-lg border border-border bg-white p-6"><Bone className="h-5 w-36"/>
          {[0, 1, 2, 3].map(j => <div key={j} className="flex gap-3 border-t border-slate-100 pt-4"><Bone className="size-9"/><div className="space-y-2"><Bone className="h-4 w-32"/><Bone className="h-3 w-24"/></div></div>)}
        </div>)}</div>
    </div>
  </div>;
}
