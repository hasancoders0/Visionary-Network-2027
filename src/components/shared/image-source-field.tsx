"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Link2, Trash2 } from "lucide-react";
import { MediaImagePicker } from "@/components/media/media-image-picker";

export type GalleryAsset = { url: string; name: string; alt: string; file?: File };

type ImageSourceFieldProps = {
  title: string;
  value: string | null;
  name: string;
  onChange: (url: string | null, name: string, file: File | null) => void;
  recommendations: string[];
  aspectClass?: string;
  compact?: boolean;
  allowLibrary?: boolean;
};

export function ImageSourceField({ title, value, name, onChange, recommendations, aspectClass = "aspect-[16/10]", compact = false, allowLibrary = false }: ImageSourceFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [publicUrl, setPublicUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [previewErrorUrl, setPreviewErrorUrl] = useState<string | null>(null);

  useEffect(() => () => { if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current); }, []);

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      setPublicUrl("");
      setUrlError("");
      onChange(url, file.name, file);
    }
    event.currentTarget.value = "";
  }

  function setImageUrl(input: string) {
    setPublicUrl(input);
    const trimmed = input.trim();
    if (!trimmed) {
      if (objectUrlRef.current) { URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; }
      setUrlError("");
      onChange(null, "", null);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Unsupported protocol");
      setUrlError("");
      if (objectUrlRef.current) { URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; }
      onChange(trimmed, parsed.pathname.split("/").filter(Boolean).at(-1) || parsed.hostname, null);
    } catch {
      setUrlError("Enter a valid public image URL that starts with https:// or http://.");
    }
  }

  function clearImage() {
    if (objectUrlRef.current) { URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; }
    setPublicUrl("");
    setUrlError("");
    onChange(null, "", null);
  }

  return (
    <div className={`grid gap-4 ${compact ? "grid-cols-1" : "sm:grid-cols-[220px_minmax(0,1fr)]"}`}>
      <div className={`group relative flex ${aspectClass} items-center justify-center overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50`}>
        {value && previewErrorUrl !== value ? <Image src={value} alt={name || `${title} preview`} fill unoptimized onError={() => setPreviewErrorUrl(value)} className="object-cover" /> : <div className="px-4 text-center text-slate-400"><ImagePlus size={24} className="mx-auto"/><span className="mt-2 block text-[11px]">{value ? "Could not load this image" : "Image preview"}</span></div>}
        {compact && value && <button type="button" onClick={clearImage} aria-label="Remove image" title="Remove image" className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-md border border-white/70 bg-white/95 text-slate-600 shadow-sm transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>}
      </div>
      <div className="min-w-0 space-y-3">
        {!compact && <div><p className="text-xs font-semibold text-slate-800">Choose an image source</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Upload from your computer or paste a publicly accessible image link.</p></div>}
        {allowLibrary && <MediaImagePicker onSelect={(url, selectedName) => {
          if (objectUrlRef.current) { URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; }
          setPublicUrl(""); setUrlError(""); setPreviewErrorUrl(null);
          onChange(url, selectedName, null);
        }}/>}
        <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => { setMode("upload"); fileInputRef.current?.click(); }} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition ${mode === "upload" ? "border-blue-200 bg-blue-50 text-primary" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><ImagePlus size={14}/>{value && mode === "upload" ? "Change image" : "Choose file"}</button><button type="button" onClick={() => setMode((current) => current === "url" ? "upload" : "url")} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition ${mode === "url" ? "border-blue-200 bg-blue-50 text-primary" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><Link2 size={14}/>Use public URL</button>{value && !compact && <button type="button" onClick={clearImage} className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-slate-500 hover:text-rose-600"><Trash2 size={13}/>Remove</button>}<input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={selectFile}/></div>
        {!compact && value && name && <p className="truncate text-[11px] font-medium text-emerald-700">Selected: {name} <span className="font-normal text-slate-400">(preview only)</span></p>}
        {mode === "url" && <label className="block text-xs font-semibold text-slate-700">Public image URL<input type="url" value={publicUrl} onChange={(event) => setImageUrl(event.target.value)} className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-xs font-normal text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="https://example.com/image.jpg" aria-invalid={Boolean(urlError)}/>{urlError ? <span role="alert" className="mt-1 block text-[11px] font-medium text-rose-600">{urlError}</span> : <span className="mt-1 block text-[11px] font-normal text-slate-400">Use a direct, publicly accessible image link.</span>}</label>}
        <div className="rounded-md bg-slate-50 px-3 py-2.5">{compact ? <p className="whitespace-nowrap text-[11px] text-slate-600"><span className="font-bold text-slate-500">Recommended image size:</span> {recommendations[0]}</p> : <><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recommended image size</p>{recommendations.map((recommendation) => <p key={recommendation} className="mt-1 text-[11px] leading-4 text-slate-600">{recommendation}</p>)}<p className="mt-1 text-[10px] leading-4 text-slate-400">Keep the main subject near the center so different layouts can crop safely.</p></>}</div>
      </div>
    </div>
  );
}

type ImageGalleryFieldProps = { images: GalleryAsset[]; onChange: (images: GalleryAsset[]) => void; recommendations: string[]; compact?: boolean };

export function ImageGalleryField({ images, onChange, recommendations, compact = false }: ImageGalleryFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const [publicUrl, setPublicUrl] = useState("");
  const [urlError, setUrlError] = useState("");

  useEffect(() => () => objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    const added = files.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      return { url, name: file.name, alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), file };
    });
    if (added.length) onChange([...images, ...added]);
    event.currentTarget.value = "";
  }

  function addUrl() {
    const trimmed = publicUrl.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Use a public image URL.");
      const name = parsed.pathname.split("/").filter(Boolean).at(-1) || parsed.hostname;
      onChange([...images, { url: trimmed, name, alt: name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") }]);
      setPublicUrl("");
      setUrlError("");
    } catch {
      setUrlError("Enter a valid public image URL that starts with https:// or http://.");
    }
  }

  function updateAlt(index: number, alt: string) {
    onChange(images.map((image, currentIndex) => currentIndex === index ? { ...image, alt } : image));
  }

  function removeImage(index: number) {
    const removed = images[index];
    if (removed?.url.startsWith("blob:")) {
      URL.revokeObjectURL(removed.url);
      objectUrlsRef.current = objectUrlsRef.current.filter((url) => url !== removed.url);
    }
    onChange(images.filter((_, currentIndex) => currentIndex !== index));
  }

  return (
    <div className="mt-5 border-t border-slate-100 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-xs font-bold text-slate-800">Image gallery</h4>{!compact && <p className="mt-1 text-[11px] text-slate-500">Add supporting images from your device or a public URL.</p>}</div><button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ImagePlus size={14}/>Choose images</button><input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={addFiles}/></div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input type="url" value={publicUrl} onChange={(event) => { setPublicUrl(event.target.value); setUrlError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addUrl(); } }} className="h-10 min-w-0 flex-1 rounded-md border border-slate-200 px-3 text-xs outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Paste a public image URL"/><button type="button" onClick={addUrl} className="h-10 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-primary hover:bg-blue-100">Add URL</button></div>{urlError && <p role="alert" className="mt-1 text-[11px] font-medium text-rose-600">{urlError}</p>}
      {images.length > 0 && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{images.map((image, index) => <div key={`${image.name}-${index}`} className="rounded-md border border-slate-200 p-2"><div className="relative aspect-[4/3] overflow-hidden rounded"><Image src={image.url} alt={image.alt || image.name} fill unoptimized className="object-cover"/><button type="button" onClick={() => removeImage(index)} aria-label={`Remove ${image.name}`} className="absolute right-1.5 top-1.5 rounded bg-white/95 p-1.5 text-slate-600 shadow hover:text-rose-600"><Trash2 size={13}/></button></div><label className="mt-2 block text-[10px] font-semibold text-slate-600">Image alt text<input value={image.alt} onChange={(event) => updateAlt(index, event.target.value)} className="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-[10px] font-normal outline-none focus:border-primary" placeholder="Describe this image"/></label></div>)}</div>}
      <div className="mt-3 rounded-md bg-slate-50 px-3 py-2">{compact ? <p className="whitespace-nowrap text-[11px] text-slate-600"><span className="font-bold text-slate-500">Recommended gallery size:</span> {recommendations[0]}</p> : <><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recommended gallery sizes</p>{recommendations.map((recommendation) => <p key={recommendation} className="mt-1 text-[11px] text-slate-600">{recommendation}</p>)}</>}</div>
    </div>
  );
}
