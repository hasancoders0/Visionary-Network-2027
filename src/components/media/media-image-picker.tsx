"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Images, X } from "lucide-react";
import type { MediaItem } from "@/features/media/types";

export function MediaImagePicker({ onSelect }: { onSelect: (url: string, name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  function show() {
    setOpen(true); setError(""); setQuery(""); setLoading(true);
    fetch("/api/media?images=1", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load images.");
      setItems(data.media);
    }).catch(error => setError(error.message)).finally(() => setLoading(false));
  }
  return <>
    <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Images size={14}/>Media library</button>
    <dialog ref={ref} onCancel={() => setOpen(false)} className="m-auto w-[min(52rem,calc(100vw-2rem))] max-h-[85vh] overflow-auto rounded-lg border border-border bg-white p-5 shadow-xl backdrop:bg-slate-950/40">
      <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">Select an image</h2><button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-2 text-slate-500"><X size={18}/></button></div>
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search images" className="my-4 w-full rounded-md border border-border px-3 py-2 text-sm"/>
      {loading ? <p className="text-sm text-slate-500">Loading images…</p> : error ? <p role="alert" className="text-sm text-rose-700">{error}</p> :
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{items.filter(item => (item.name + " " + item.alt).toLowerCase().includes(query.toLowerCase())).map(item =>
        <button key={item.url} type="button" onClick={() => { onSelect(item.url, item.name); setOpen(false); }} className="min-w-0 overflow-hidden rounded-md border border-border text-left hover:border-primary">
          <div className="relative aspect-[4/3] bg-slate-50"><Image src={item.url} alt={item.alt || item.name} fill unoptimized className="object-contain"/></div><p className="truncate px-2 py-2 text-xs">{item.name}</p>
        </button>)}</div>}
    </dialog>
  </>;
}
