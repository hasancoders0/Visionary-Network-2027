"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Image as ImageIcon, FileText, Video, Upload, Download, Trash2, Copy, Grid2X2, List, Search, Save, ChevronLeft, ChevronRight } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ActionButton } from "@/components/ui/action-button";
import { ActionFeedback, type ActionNotice } from "@/components/ui/action-feedback";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { mediaExtensions, type MediaItem, type MediaKind } from "@/features/media/types";

const accept = Object.values(mediaExtensions).flat().map(ext => "." + ext).join(",");
const sizeLabel = (size: number) => size < 1024 ? size + " B" : size < 1024 * 1024 ? (size / 1024).toFixed(1) + " KB" : (size / 1024 / 1024).toFixed(1) + " MB";
const input = "rounded-md border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary";
function KindIcon({ kind }: { kind: MediaKind }) {
  const Icon = kind === "image" ? ImageIcon : kind === "pdf" ? FileText : Video;
  return <Icon size={20}/>;
}
function Preview({ item, large = false }: { item: MediaItem; large?: boolean }) {
  if (item.kind === "image") return <Image src={item.url} alt={item.alt || item.name} fill unoptimized className="object-contain"/>;
  if (large && item.kind === "video") return <video src={item.url} controls preload="metadata" className="h-full w-full object-contain"/>;
  if (large && item.kind === "pdf") return <iframe src={item.url} title={item.name} className="h-full w-full border-0"/>;
  return <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500"><KindIcon kind={item.kind}/><span className="text-xs uppercase">{item.kind}</span></div>;
}
export function MediaLibrary() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [selected, setSelected] = useState("");
  const [draftAlt, setDraftAlt] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const current = items.find(item => item.url === selected);
  const alt = draftAlt ?? current?.alt ?? "";
  const load = useCallback(async (prefer?: string) => {
    const response = await fetch("/api/media", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load media.");
    const rows: MediaItem[] = data.media;
    setItems(rows);
    setSelected(previous => rows.some(row => row.url === prefer) ? prefer! : rows.some(row => row.url === previous) ? previous : rows[0]?.url || "");
  }, []);
  useEffect(() => {
    void Promise.resolve().then(() => load()).catch(error => setNotice({ kind: "error", text: error.message })).finally(() => setLoading(false));
  }, [load]);
  const filtered = useMemo(() => items.filter(item => (kind === "all" || item.kind === kind) && (item.name + " " + item.alt + " " + item.url).toLowerCase().includes(search.toLowerCase())), [items, kind, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(page, pages);
  const visible = filtered.slice((safePage - 1) * limit, safePage * limit);
  async function upload(files: FileList | File[] | null) {
    if (!files?.length) return;
    setBusy("upload");
    let count = 0, last = "";
    try {
      for (const file of Array.from(files)) {
        const body = new FormData(); body.set("file", file);
        const response = await fetch("/api/media", { method: "POST", body });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Upload failed.");
        count++; last = result.url;
      }
      setSearch(""); setKind("all"); setPage(1);
      setNotice({ kind: "success", text: count + " media file(s) uploaded." });
    } catch (error) {
      setNotice({ kind: "error", text: (count ? count + " uploaded. " : "") + (error instanceof Error ? error.message : "Upload failed.") });
    } finally {
      if (count) await load(last).catch(() => undefined);
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  function hasFiles(event: DragEvent) {
    return Array.from(event.dataTransfer.types).includes("Files");
  }
  function onDragEnter(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current++;
    if (!busy) setDragging(true);
  }
  function onDragLeave(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setDragging(false);
  }
  function onDrop(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (!busy) void upload(Array.from(event.dataTransfer.files));
  }
  async function change(method: "PATCH" | "DELETE") {
    if (!current) return;
    setBusy(method);
    try {
      const response = await fetch("/api/media", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: current.url, alt }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Media operation failed.");
      await load();
      setDraftAlt(null);
      setConfirm(false);
      setNotice({ kind: "success", text: method === "PATCH" ? "Alt text saved." : "Media deleted." });
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Media operation failed." }); setConfirm(false); }
    finally { setBusy(null); }
  }
  async function copyUrl() {
    if (!current) return;
    try { await navigator.clipboard.writeText(new URL(current.url, window.location.origin).href); setNotice({ kind: "success", text: "Media URL copied." }); }
    catch { setNotice({ kind: "error", text: "Could not copy the URL." }); }
  }
  return <WorkspacePageLayout icon={<ImageIcon size={20}/>} title="Media library" description="Browse and manage public images, PDFs and videos."
    headerAction={<div className="flex flex-col items-start gap-1.5 sm:items-end"><input ref={fileRef} type="file" accept={accept} multiple className="sr-only" onChange={event => void upload(event.target.files)}/>
      <ActionButton size="sm" loading={busy === "upload"} disabled={Boolean(busy)} onClick={() => fileRef.current?.click()} icon={<Upload size={16}/>} iconPosition="left">{busy === "upload" ? "Uploading…" : "Upload media"}</ActionButton>
      <p className="text-xs text-slate-500">Or drag and drop files here. Up to 50 MB per file.</p></div>}
    leftPanel={<div className="relative min-h-40 space-y-4" onDragEnter={onDragEnter} onDragLeave={onDragLeave}
      onDragOver={event => { if (hasFiles(event)) { event.preventDefault(); event.dataTransfer.dropEffect = busy ? "none" : "copy"; } }} onDrop={onDrop}>
      {dragging && <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-blue-50/95">
        <div className="flex flex-col items-center gap-2 text-primary"><Upload size={28}/><span className="font-semibold">Drop files to upload</span></div>
      </div>}
      <ActionFeedback notice={notice} onDismiss={dismiss}/>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-40 flex-1"><Search size={16} className="absolute left-3 top-2.5 text-slate-400"/><input className={input + " w-full pl-9"} placeholder="Search media" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}/></label>
        <select className={input} aria-label="Media type" value={kind} onChange={event => { setKind(event.target.value); setPage(1); }}><option value="all">All types</option><option value="image">Images</option><option value="pdf">PDFs</option><option value="video">Videos</option></select>
        <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={input + (view === "grid" ? " text-primary" : "")}><Grid2X2 size={16}/></button>
        <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")} className={input + (view === "list" ? " text-primary" : "")}><List size={16}/></button>
      </div>
      {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading media…</p> : !visible.length ? <p className="py-10 text-center text-sm text-slate-500">No media found.</p> :
      <div className={view === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" : "overflow-hidden rounded-md border border-border"}>{view === "list" &&
        <div className="grid grid-cols-[minmax(0,1fr)_4rem_5rem] items-center gap-3 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500 sm:grid-cols-[minmax(0,1fr)_5rem_6rem]">
          <span>File name</span><span>Type</span><span>Size</span>
        </div>}{visible.map(item =>
        <button type="button" key={item.url} onClick={() => { setSelected(item.url); setDraftAlt(null); }} aria-pressed={selected === item.url}
          className={view === "list"
            ? `grid w-full grid-cols-[minmax(0,1fr)_4rem_5rem] items-center gap-3 border-t border-border px-3 py-2 text-left transition hover:bg-slate-50 sm:grid-cols-[minmax(0,1fr)_5rem_6rem] ${selected === item.url ? "bg-blue-50 text-primary" : "bg-white"}`
            : `overflow-hidden rounded-md border text-left transition hover:border-primary ${selected === item.url ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
          {view === "list" ? <>
            <div className="flex min-w-0 items-center gap-3"><div className="relative size-10 shrink-0 overflow-hidden rounded bg-slate-50"><Preview item={item}/></div>
              <span className="truncate text-xs font-semibold text-slate-800" title={item.name}>{item.name}</span></div>
            <span className="text-xs text-slate-600">{item.kind.toUpperCase()}</span><span className="text-xs text-slate-600">{sizeLabel(item.size)}</span>
          </> : <>
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50"><Preview item={item}/></div>
            <div className="min-w-0 px-2 py-2"><p className="truncate text-xs font-semibold text-slate-800" title={item.name}>{item.name}</p><p className="text-[11px] text-slate-500">{item.kind.toUpperCase()} · {sizeLabel(item.size)}</p></div>
          </>}
        </button>)}</div>}
      {filtered.length > 10 && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-slate-600">
        <select aria-label="Items per page" className={input} value={limit} onChange={event => { setLimit(Number(event.target.value)); setPage(1); }}>{[10,20,50].map(n => <option key={n} value={n}>{n} per page</option>)}</select>
        {pages > 1 && <div className="flex items-center gap-2"><button type="button" className={input} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} aria-label="Previous page"><ChevronLeft size={15}/></button>{safePage} / {pages}<button type="button" className={input} disabled={safePage >= pages} onClick={() => setPage(safePage + 1)} aria-label="Next page"><ChevronRight size={15}/></button></div>}
      </div>}
    </div>}
    rightPanel={current ? <div className="space-y-4"><h2 className="font-semibold">Media details</h2>
      <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-border bg-slate-50"><Preview item={current} large/></div>
      <div><p className="break-all text-sm font-semibold">{current.name}</p><p className="mt-1 text-xs text-slate-500">{current.kind.toUpperCase()} · {sizeLabel(current.size)}</p></div>
      <label className="block space-y-1.5 text-sm font-medium"><span>Alt text</span><textarea className={input + " w-full"} rows={3} maxLength={500} value={alt} onChange={event => setDraftAlt(event.target.value)} placeholder="Describe this media"/></label>
      <ActionButton size="sm" fullWidth loading={busy === "PATCH"} disabled={Boolean(busy) || alt === current.alt} onClick={() => change("PATCH")} icon={<Save size={15}/>} iconPosition="left">Save alt text</ActionButton>
      <label className="block space-y-1.5 text-sm font-medium"><span>File URL</span><input readOnly className={input + " w-full"} value={current.url}/></label>
      <div className="flex flex-wrap gap-2"><ActionButton size="sm" variant="outline" onClick={copyUrl} icon={<Copy size={14}/>} iconPosition="left">Copy URL</ActionButton>
        <a href={current.url} download={current.name} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold"><Download size={15}/>Download</a></div>
      {current.protected ? <p className="text-xs text-slate-500">System assets are protected from deletion.</p> :
        <ActionButton size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => setConfirm(true)} className="!text-rose-700" icon={<Trash2 size={15}/>} iconPosition="left">Delete media</ActionButton>}
      <ConfirmDialog open={confirm} title="Delete media?" description="This permanently removes the public file. Files referenced in database records cannot be deleted." busy={busy === "DELETE"} onCancel={() => setConfirm(false)} onConfirm={() => void change("DELETE")}/>
    </div> : <p className="text-sm text-slate-500">Select a file to view its details.</p>}
  />;
}

