"use client";

import { Link2, Plus, Trash2 } from "lucide-react";
import type { ProjectAssetLink } from "@/features/projects/project-types";

const inputClass = "h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function ProjectAssetsField({ value, onChange }: { value: ProjectAssetLink[]; onChange: (assets: ProjectAssetLink[]) => void }) {
  function update(index: number, key: keyof ProjectAssetLink, nextValue: string) {
    onChange(value.map((asset, assetIndex) => assetIndex === index ? { ...asset, [key]: nextValue } : asset));
  }

  return <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">04</span><h3 className="font-heading text-base font-bold text-slate-900">Project assets</h3></div><p className="mt-1 text-xs leading-5 text-slate-500">Add shared folders, briefs, designs, or other project resources with a clear label.</p></div><button type="button" onClick={() => onChange([...value, { label: "", url: "" }])} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-blue-200 bg-white px-3 text-xs font-semibold text-primary transition hover:bg-blue-50"><Plus size={14}/>Add asset link</button></div>
    <div className="mt-4 space-y-3">{value.map((asset, index) => <div key={index} className="grid gap-2 rounded-md border border-slate-100 bg-slate-50/60 p-3 sm:grid-cols-[minmax(0,.65fr)_minmax(0,1.35fr)_40px]"><label className="block text-[11px] font-semibold text-slate-600">Link label<input value={asset.label} onChange={(event) => update(index, "label", event.target.value)} className={`${inputClass} mt-1.5`} placeholder="e.g. Shared design files" /></label><label className="block text-[11px] font-semibold text-slate-600">URL<span className="relative block"><Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input type="url" value={asset.url} onChange={(event) => update(index, "url", event.target.value)} className={`${inputClass} mt-1.5 pl-9`} placeholder="https://…" /></span></label><button type="button" onClick={() => onChange(value.filter((_, assetIndex) => assetIndex !== index))} aria-label={`Remove asset link ${index + 1}`} className="mt-5 inline-flex size-10 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button></div>)}</div>
    {!value.length && <div className="mt-4 rounded-md border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-500">No project links added.</div>}
  </section>;
}
