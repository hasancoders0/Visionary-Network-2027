"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check, Clock3, Eye, FileImage, Globe2, ImagePlus, Search, Tag, X } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/shared/rich-content-editor";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

function toSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function toEditableSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, "");
}

export function BlogPostEditorForm() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaTitleEdited, setMetaTitleEdited] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [contentHtml, setContentHtml] = useState("");
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState("");
  const [thumbnailAlt, setThumbnailAlt] = useState("");
  const [featured, setFeatured] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewCloseRef = useRef<HTMLButtonElement>(null);
  const previewReturnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => () => { if (thumbnail) URL.revokeObjectURL(thumbnail); }, [thumbnail]);
  useEffect(() => {
    if (!slugEdited) setSlug(toSlug(title));
  }, [title, slugEdited]);

  useEffect(() => {
    if (!previewOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    previewCloseRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setPreviewOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      previewReturnFocusRef.current?.focus();
    };
  }, [previewOpen]);

  function openPreview() {
    previewReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPreviewOpen(true);
  }

  function addTag(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault();
    const nextTag = tagInput.trim().replace(/,$/, "");
    if (nextTag && !tags.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())) setTags((current) => [...current, nextTag]);
    setTagInput("");
  }

  function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    openPreview();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link href="/cms/blogs" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14} />Back to blogs</Link>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Insights CMS</p>
          <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Create blog post</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Write, format, and prepare search details in one focused editor.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"><Clock3 size={14} />Preview mode · not saved</span>
      </div>

      <form onSubmit={handlePreview} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h3 className="font-heading text-base font-bold text-slate-900">Post details</h3></div>
            <label className={`mt-5 block ${labelClass}`}>Title <span className="text-rose-500">*</span>
              <input required value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!metaTitleEdited) setMetaTitle(value); }} className={inputClass} placeholder="Write a clear, useful title" />
            </label>
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_220px]">
              <div className={labelClass}><label htmlFor="blog-slug">URL slug <span className="text-rose-500">*</span></label>
                <div className="mt-2 flex h-11 items-center overflow-hidden rounded-md border border-slate-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="shrink-0 bg-slate-50 px-3 text-xs text-slate-400">/blogs/</span><input id="blog-slug" required value={slug} onChange={(event) => { setSlug(toEditableSlug(event.target.value)); setSlugEdited(true); }} onBlur={() => setSlug((current) => toSlug(current))} className="h-full min-w-0 flex-1 border-0 px-2 text-sm text-slate-800 outline-none" placeholder="post-url" /></div>
                <span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-normal text-slate-400">{slugEdited ? "Custom slug" : "Generated from title"}{slugEdited && <button type="button" onClick={() => { setSlug(toSlug(title)); setSlugEdited(false); }} className="font-semibold text-primary transition hover:text-primary-hover">Use title</button>}</span>
              </div>
              <label className={labelClass}>Category
                <select disabled value="" className={inputClass + " cursor-not-allowed bg-slate-50 text-slate-500"}><option value="">Add categories first</option></select>
                <span className="mt-1.5 block text-[11px] font-normal text-slate-400">Category options load after database setup.</span>
              </label>
            </div>
            <label className={`mt-4 block ${labelClass}`}>Short excerpt
              <textarea value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} maxLength={240} className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="A concise summary for article cards and search previews." />
              <span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{excerpt.length}/240</span>
            </label>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h3 className="font-heading text-base font-bold text-slate-900">Thumbnail image</h3></div>
            <div className="mt-5 grid gap-5 sm:grid-cols-[220px_1fr]">
              <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50">
                {thumbnail ? <Image src={thumbnail} alt={thumbnailAlt || (title ? `${title} thumbnail preview` : "Blog thumbnail preview")} fill unoptimized className="object-cover" /> : <div className="text-center text-slate-400"><FileImage size={24} className="mx-auto" /><span className="mt-2 block text-[11px]">Image preview</span></div>}
              </div>
              <div className="flex flex-col items-start justify-center">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50/60"><ImagePlus size={15} className="text-primary" />{thumbnail ? "Change thumbnail" : "Choose thumbnail"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setThumbnail(URL.createObjectURL(file)); setThumbnailName(file.name); } event.currentTarget.value = ""; }} /></label>
                <p className="mt-3 text-xs leading-5 text-slate-500">Use a clear landscape image. PNG, JPG, or WebP.</p>
                {thumbnailName && <p className="mt-2 max-w-full truncate text-xs font-medium text-emerald-700"><Check size={13} className="mr-1 inline" />{thumbnailName} · local preview only</p>}
                <label className={`mt-4 block w-full ${labelClass}`}>Image alt text
                  <input value={thumbnailAlt} onChange={(event) => setThumbnailAlt(event.target.value)} className={inputClass} placeholder="Describe the image for accessibility" />
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">03</span><h3 className="font-heading text-base font-bold text-slate-900">Article content</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Build the article with formatted text, images, and reusable column layouts.</p></div><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Rich content</span></div>
            <div className="mt-5"><RichContentEditor value={contentHtml} onChange={setContentHtml} /></div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">04</span><h3 className="font-heading text-base font-bold text-slate-900">Search optimization</h3></div>
            <div className="mt-5 space-y-4">
              <label className={`block ${labelClass}`}>Meta title
                <input value={metaTitle} onChange={(event) => { setMetaTitle(event.target.value); setMetaTitleEdited(true); }} maxLength={70} className={inputClass} placeholder="Search result title" />
                <span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaTitle.length}/70 characters</span>
              </label>
              <label className={`block ${labelClass}`}>Meta description
                <textarea value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={170} rows={3} className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Describe what readers will learn from this article." />
                <span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaDescription.length}/170 characters</span>
              </label>
              <label className={`block ${labelClass}`}>Primary keyword
                <div className="relative"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={primaryKeyword} onChange={(event) => setPrimaryKeyword(event.target.value)} className={inputClass + " pl-9"} placeholder="Main search phrase" /></div>
              </label>
              <div><label htmlFor="blog-tags" className={labelClass}>Tags</label><div className="mt-2 flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700"><Tag size={11} />{tag}<button type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} aria-label={`Remove ${tag}`} className="ml-0.5 text-blue-500 hover:text-blue-900"><X size={12} /></button></span>)}<input id="blog-tags" value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={addTag} className="min-w-32 flex-1 border-0 py-1 text-xs outline-none placeholder:text-slate-400" placeholder="Type a tag and press Enter" /></div><p className="mt-1.5 text-[11px] font-normal text-slate-400">Use a few specific topics related to the article.</p></div>
            </div>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="rounded-md border border-border bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2"><Eye size={16} className="text-primary" /><h3 className="font-heading text-sm font-bold text-slate-900">Search preview</h3></div>
            <div className="mt-4 rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="truncate text-[11px] text-emerald-700">visionarynetwork.com/blogs/{slug || "your-post"}</p><p className="mt-1 line-clamp-2 text-base font-medium leading-5 text-blue-800">{metaTitle || title || "Your article title"}</p><p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-600">{metaDescription || excerpt || "Your article description will appear in this preview."}</p></div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500">Slug status</span><span className={`font-semibold ${slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? "text-emerald-700" : "text-amber-700"}`}>{slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? "Looks good" : "Add a valid slug"}</span></div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm">
            <h3 className="font-heading text-sm font-bold text-slate-900">Publishing</h3>
            <label className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-600"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} className="size-4 accent-blue-600" />Feature this article</label>
            <div className="mt-5 grid gap-2"><button type="submit" disabled className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white opacity-50" title="Database save is not connected yet">Save draft</button><button type="button" disabled className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-500" title="Database publish is not connected yet">Publish post<ArrowUpRight size={14} /></button><button type="button" onClick={openPreview} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-200 bg-white px-4 text-xs font-bold text-primary transition hover:bg-blue-50"><Eye size={14} />Preview article</button></div>
            <p className="mt-3 text-[11px] leading-5 text-slate-400">Save and publish become available when database and media storage are connected.</p>
          </section>

          <section className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-2.5"><Globe2 size={15} className="mt-0.5 shrink-0 text-slate-500" /><p className="text-[11px] leading-5 text-slate-500">Categories are managed separately. <Link href="/cms/categories" className="font-semibold text-primary hover:underline">Open categories</Link> to prepare blog topics.</p></div>
          </section>
        </aside>
      </form>

      {previewOpen && <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm sm:p-8" role="dialog" aria-modal="true" aria-label="Blog preview" tabIndex={-1} onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewOpen(false); }}>
        <div className="mx-auto my-4 max-w-4xl overflow-hidden rounded-md bg-white shadow-2xl sm:my-10">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Article preview</p><p className="mt-1 text-xs text-slate-500">Preview only · not published</p></div><button ref={previewCloseRef} type="button" onClick={() => setPreviewOpen(false)} aria-label="Close preview" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>
          <article className="mx-auto max-w-3xl px-5 py-8 sm:px-10 sm:py-12">{featured && <span className="mb-3 inline-flex rounded border border-blue-100 bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">Featured</span>}<p className="text-xs font-bold uppercase tracking-[.15em] text-primary">{tags[0] || "Insights"}</p><h1 className="mt-3 font-heading text-3xl font-extrabold leading-tight text-slate-950 sm:text-5xl">{title || "Your article title"}</h1><p className="mt-4 text-base leading-7 text-slate-600">{excerpt || "Your article summary will appear here."}</p>{thumbnail && <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-md"><Image src={thumbnail} alt={thumbnailAlt || (title ? `${title} thumbnail` : "Blog thumbnail")} fill unoptimized className="object-cover" /></div>}<div className="rich-content mt-8" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(contentHtml) }} />{!contentHtml && <p className="text-sm text-slate-400">Article content preview will appear here.</p>}</article>
        </div>
      </div>}
    </div>
  );
}
