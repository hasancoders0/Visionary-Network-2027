"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check, Clock3, Eye, FileImage, ImagePlus, Plus, Tag, Trash2, X } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/shared/rich-content-editor";

type PackageKey = "basic" | "standard" | "premium";
type OfferPackage = { name: string; description: string; price: string; deliveryDays: string; revisions: string; features: string };
type FaqItem = { id: number; question: string; answer: string };

const packageOrder: PackageKey[] = ["basic", "standard", "premium"];
const packageLabels: Record<PackageKey, string> = { basic: "Basic", standard: "Standard", premium: "Premium" };
const defaultPackages: Record<PackageKey, OfferPackage> = {
  basic: { name: "Starter", description: "A focused starting point for smaller needs.", price: "", deliveryDays: "3", revisions: "1", features: "Core deliverable\nOne project milestone" },
  standard: { name: "Growth", description: "More room for a complete solution.", price: "", deliveryDays: "5", revisions: "2", features: "Everything in Starter\nExpanded scope\nProgress update" },
  premium: { name: "Complete", description: "A thorough package with added support.", price: "", deliveryDays: "7", revisions: "3", features: "Everything in Growth\nFull project scope\nPriority support" },
};
const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

function toSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function toEditableSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, "");
}

export function ServiceOfferEditorForm() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [packages, setPackages] = useState(defaultPackages);
  const [faqs, setFaqs] = useState<FaqItem[]>([{ id: 1, question: "", answer: "" }]);
  const [nextFaqId, setNextFaqId] = useState(2);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState("");
  const [thumbnailAlt, setThumbnailAlt] = useState("");
  const [gallery, setGallery] = useState<{ url: string; name: string }[]>([]);
  const [requirements, setRequirements] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaTitleEdited, setMetaTitleEdited] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const mediaUrlsRef = useRef<string[]>([]);
  const previewCloseRef = useRef<HTMLButtonElement>(null);
  const previewReturnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!slugEdited) setSlug(toSlug(title));
  }, [title, slugEdited]);
  useEffect(() => {
    return () => mediaUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);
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

  function chooseThumbnail(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      mediaUrlsRef.current.push(url);
      setThumbnail(url);
      setThumbnailName(file.name);
    }
    event.currentTarget.value = "";
  }

  function chooseGallery(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    const newImages = files.map((file) => {
      const url = URL.createObjectURL(file);
      mediaUrlsRef.current.push(url);
      return { url, name: file.name };
    });
    setGallery((current) => [...current, ...newImages]);
    event.currentTarget.value = "";
  }

  function updatePackage(key: PackageKey, field: keyof OfferPackage, value: string) {
    setPackages((current) => ({ ...current, [key]: { ...current[key], [field]: value } }));
  }

  function updateFaq(id: number, field: "question" | "answer", value: string) {
    setFaqs((current) => current.map((faq) => faq.id === id ? { ...faq, [field]: value } : faq));
  }

  function addFaq() {
    setFaqs((current) => [...current, { id: nextFaqId, question: "", answer: "" }]);
    setNextFaqId((current) => current + 1);
  }

  function addTag(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault();
    const nextTag = tagInput.trim().replace(/,$/, "");
    if (nextTag && !tags.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())) setTags((current) => [...current, nextTag]);
    setTagInput("");
  }

  function openPreview() {
    previewReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPreviewOpen(true);
  }

  function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    openPreview();
  }

  const isValidSlug = Boolean(slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link href="/cms/services" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14} />Back to services</Link>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Services CMS</p>
          <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Create a service</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Shape your offer, set clear package options, and prepare the public service page.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"><Clock3 size={14} />Preview mode · not saved</span>
      </div>

      <form onSubmit={handlePreview} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h3 className="font-heading text-base font-bold text-slate-900">Service details</h3></div>
            <label className={`mt-5 block ${labelClass}`}>Service title <span className="text-rose-500">*</span><input required value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!metaTitleEdited) setMetaTitle(value); }} className={inputClass} placeholder="Example: Build a conversion-focused business website" /></label>
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_230px]">
              <div className={labelClass}><label htmlFor="service-slug">URL slug <span className="text-rose-500">*</span></label><div className="mt-2 flex h-11 items-center overflow-hidden rounded-md border border-slate-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="shrink-0 bg-slate-50 px-3 text-xs text-slate-400">/services/</span><input id="service-slug" required value={slug} onChange={(event) => { setSlug(toEditableSlug(event.target.value)); setSlugEdited(true); }} onBlur={() => setSlug((current) => toSlug(current))} className="h-full min-w-0 flex-1 border-0 px-2 text-sm text-slate-800 outline-none" placeholder="service-url" /></div><span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-normal text-slate-400">{slugEdited ? "Custom slug" : "Generated from title"}{slugEdited && <button type="button" onClick={() => { setSlug(toSlug(title)); setSlugEdited(false); }} className="font-semibold text-primary hover:text-primary-hover">Use title</button>}</span></div>
              <label className={labelClass}>Service category<select disabled value="" className={inputClass + " cursor-not-allowed bg-slate-50 text-slate-500"}><option value="">Add categories first</option></select><span className="mt-1.5 block text-[11px] font-normal text-slate-400">Category options load after database setup.</span></label>
            </div>
            <label className={`mt-4 block ${labelClass}`}>Short summary <span className="text-rose-500">*</span><textarea required value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={240} rows={3} className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Explain the outcome clients can expect." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{summary.length}/240</span></label>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h3 className="font-heading text-base font-bold text-slate-900">Service thumbnail and gallery</h3></div>
            <div className="mt-5 grid gap-5 sm:grid-cols-[220px_1fr]">
              <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50">{thumbnail ? <Image src={thumbnail} alt={thumbnailAlt || (title ? `${title} service thumbnail` : "Service thumbnail preview")} fill unoptimized className="object-cover" /> : <div className="text-center text-slate-400"><FileImage size={24} className="mx-auto" /><span className="mt-2 block text-[11px]">Cover image preview</span></div>}</div>
              <div className="flex flex-col items-start justify-center"><label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50/60"><ImagePlus size={15} className="text-primary" />{thumbnail ? "Change cover image" : "Choose cover image"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={chooseThumbnail} /></label><p className="mt-3 text-xs leading-5 text-slate-500">Use a clear image that represents the service. PNG, JPG, or WebP.</p>{thumbnailName && <p className="mt-2 max-w-full truncate text-xs font-medium text-emerald-700"><Check size={13} className="mr-1 inline" />{thumbnailName} · preview only</p>}<label className={`mt-4 block w-full ${labelClass}`}>Cover image alt text<input value={thumbnailAlt} onChange={(event) => setThumbnailAlt(event.target.value)} className={inputClass} placeholder="Describe the image for accessibility" /></label></div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-xs font-bold text-slate-800">More service images</h4><p className="mt-1 text-[11px] text-slate-500">Add examples or screenshots for the service gallery.</p></div><label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><Plus size={14} />Add images<input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={chooseGallery} /></label></div>{gallery.length > 0 && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{gallery.map((image, index) => <div key={`${image.name}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-md border border-slate-200"><Image src={image.url} alt={image.name} fill unoptimized className="object-cover" /><button type="button" onClick={() => setGallery((current) => current.filter((_, imageIndex) => imageIndex !== index))} aria-label={`Remove ${image.name}`} className="absolute right-2 top-2 rounded-md bg-white/95 p-1.5 text-slate-600 shadow transition hover:text-rose-600"><Trash2 size={13} /></button></div>)}</div>}</div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">03</span><h3 className="font-heading text-base font-bold text-slate-900">What this service includes</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Describe your process, deliverables, and what makes this offer useful.</p></div><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Rich content</span></div>
            <div className="mt-5"><RichContentEditor value={description} onChange={setDescription} /></div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">04</span><h3 className="font-heading text-base font-bold text-slate-900">Pricing packages</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Offer clear service levels so clients can choose the right scope.</p></div><span className="rounded-md bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary">3 tiers</span></div>
            <div className="mt-5 grid gap-4 lg:grid-cols-3">{packageOrder.map((key) => {
              const offer = packages[key];
              return <div key={key} className={`rounded-md border p-4 ${key === "standard" ? "border-blue-200 bg-blue-50/30" : "border-slate-200 bg-white"}`}><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{packageLabels[key]}</span>{key === "standard" && <span className="rounded bg-blue-100 px-2 py-1 text-[9px] font-bold text-blue-700">POPULAR</span>}</div><label className={`mt-3 block ${labelClass}`}>Package name<input value={offer.name} onChange={(event) => updatePackage(key, "name", event.target.value)} className={inputClass} /></label><label className={`mt-3 block ${labelClass}`}>Short description<textarea value={offer.description} onChange={(event) => updatePackage(key, "description", event.target.value)} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3 py-2.5 text-xs leading-5 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label><label className={`mt-3 block ${labelClass}`}>Price (USD)<div className="mt-2 flex h-11 items-center rounded-md border border-slate-200 bg-white px-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="text-sm text-slate-400">$</span><input type="number" min="0" step="1" value={offer.price} onChange={(event) => updatePackage(key, "price", event.target.value)} className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm text-slate-800 outline-none" placeholder="0" /></div></label><div className="mt-3 grid grid-cols-2 gap-2"><label className={labelClass}>Delivery days<input type="number" min="1" value={offer.deliveryDays} onChange={(event) => updatePackage(key, "deliveryDays", event.target.value)} className={inputClass} /></label><label className={labelClass}>Revisions<input type="number" min="0" value={offer.revisions} onChange={(event) => updatePackage(key, "revisions", event.target.value)} className={inputClass} /></label></div><label className={`mt-3 block ${labelClass}`}>What's included<textarea value={offer.features} onChange={(event) => updatePackage(key, "features", event.target.value)} rows={5} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3 py-2.5 text-xs leading-5 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Add one feature per line" /><span className="mt-1 block text-[10px] font-normal text-slate-400">Enter one feature per line.</span></label></div>;
            })}</div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">05</span><h3 className="font-heading text-base font-bold text-slate-900">Frequently asked questions</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Answer the questions clients often ask before they start.</p></div><button type="button" onClick={addFaq} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><Plus size={14} />Add FAQ</button></div>
            <div className="mt-5 space-y-3">{faqs.map((faq, index) => <div key={faq.id} className="rounded-md border border-slate-200 bg-slate-50/50 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Question {index + 1}</span>{faqs.length > 1 && <button type="button" onClick={() => setFaqs((current) => current.filter((item) => item.id !== faq.id))} aria-label={`Remove question ${index + 1}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>}</div><label className={`block ${labelClass}`}>Question<input value={faq.question} onChange={(event) => updateFaq(faq.id, "question", event.target.value)} className={inputClass} placeholder="What do you need from me to get started?" /></label><label className={`mt-3 block ${labelClass}`}>Answer<textarea value={faq.answer} onChange={(event) => updateFaq(faq.id, "answer", event.target.value)} rows={3} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Write a clear, helpful answer." /></label></div>)}</div>
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">06</span><h3 className="font-heading text-base font-bold text-slate-900">What you need from the client</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">List the information or materials a client should provide after ordering.</p><textarea value={requirements} onChange={(event) => setRequirements(event.target.value)} rows={4} className="mt-4 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="For example: project goals, brand assets, and required access." />
          </section>

          <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">07</span><h3 className="font-heading text-base font-bold text-slate-900">Search optimization</h3></div><div className="mt-5 space-y-4"><label className={`block ${labelClass}`}>Meta title<input value={metaTitle} onChange={(event) => { setMetaTitle(event.target.value); setMetaTitleEdited(true); }} maxLength={70} className={inputClass} placeholder="Search result title" /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaTitle.length}/70 characters</span></label><label className={`block ${labelClass}`}>Meta description<textarea value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={170} rows={3} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Explain the value of this service in search results." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaDescription.length}/170 characters</span></label><label className={`block ${labelClass}`}>Primary keyword<input value={primaryKeyword} onChange={(event) => setPrimaryKeyword(event.target.value)} className={inputClass} placeholder="Main search phrase" /></label><div><label htmlFor="service-tags" className={labelClass}>Tags</label><div className="mt-2 flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700"><Tag size={11} />{tag}<button type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} aria-label={`Remove ${tag}`} className="ml-0.5 text-blue-500 hover:text-blue-900"><X size={12} /></button></span>)}<input id="service-tags" value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={addTag} className="min-w-32 flex-1 border-0 py-1 text-xs outline-none placeholder:text-slate-400" placeholder="Type a tag and press Enter" /></div></div></div>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="rounded-md border border-border bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Eye size={16} className="text-primary" /><h3 className="font-heading text-sm font-bold text-slate-900">Search preview</h3></div><div className="mt-4 rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="truncate text-[11px] text-emerald-700">visionarynetwork.com/services/{slug || "your-service"}</p><p className="mt-1 line-clamp-2 text-base font-medium leading-5 text-blue-800">{metaTitle || title || "Your service title"}</p><p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-600">{metaDescription || summary || "Your service summary will appear here."}</p></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500">Slug status</span><span className={`font-semibold ${isValidSlug ? "text-emerald-700" : "text-amber-700"}`}>{isValidSlug ? "Looks good" : "Add a valid slug"}</span></div></section>
          <section className="rounded-md border border-border bg-white p-5 shadow-sm"><h3 className="font-heading text-sm font-bold text-slate-900">Publishing</h3><label className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-600"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} className="size-4 accent-blue-600" />Feature this service</label><div className="mt-5 grid gap-2"><button type="submit" disabled className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white opacity-50" title="Database save is not connected yet">Save draft</button><button type="button" disabled className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-500" title="Database publish is not connected yet">Publish service<ArrowUpRight size={14} /></button><button type="button" onClick={openPreview} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-200 bg-white px-4 text-xs font-bold text-primary transition hover:bg-blue-50"><Eye size={14} />Preview service</button></div><p className="mt-3 text-[11px] leading-5 text-slate-400">Save and publish become available when database and media storage are connected.</p></section>
          <section className="rounded-md border border-slate-200 bg-slate-50 p-4"><p className="text-[11px] leading-5 text-slate-500">Choose a category after categories are connected. Pricing and package details will appear on the public service page.</p></section>
        </aside>
      </form>

      {previewOpen && <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm sm:p-8" role="dialog" aria-modal="true" aria-label="Service preview" tabIndex={-1} onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewOpen(false); }}><div className="mx-auto my-4 max-w-6xl overflow-hidden rounded-md bg-white shadow-2xl sm:my-10"><div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Service preview</p><p className="mt-1 text-xs text-slate-500">Preview only · not published</p></div><button ref={previewCloseRef} type="button" onClick={() => setPreviewOpen(false)} aria-label="Close preview" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><div className="mx-auto max-w-5xl px-5 py-7 sm:px-10 sm:py-10"><div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_330px]"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-primary">{tags[0] || "Professional service"}</p>{featured && <span className="mt-3 inline-flex rounded bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">Featured</span>}<h1 className="mt-3 font-heading text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">{title || "Your service title"}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{summary || "Your service summary will appear here."}</p>{thumbnail && <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-md"><Image src={thumbnail} alt={thumbnailAlt || "Service cover"} fill unoptimized className="object-cover" /></div>}<div className="rich-content mt-7" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(description) }} />{!description && <p className="mt-7 text-sm text-slate-400">Detailed service information will appear here.</p>}{gallery.length > 0 && <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((item, index) => <div key={`${item.name}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-md"><Image src={item.url} alt={item.name} fill unoptimized className="object-cover" /></div>)}</div>}<section className="mt-9"><h2 className="font-heading text-xl font-bold text-slate-900">Frequently asked questions</h2><div className="mt-4 space-y-4">{faqs.filter((item) => item.question.trim() || item.answer.trim()).map((item) => <div key={item.id} className="border-b border-slate-100 pb-4"><h3 className="text-sm font-bold text-slate-800">{item.question || "Question"}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.answer || "Answer"}</p></div>)}{!faqs.some((item) => item.question.trim() || item.answer.trim()) && <p className="text-sm text-slate-400">Add answers to common client questions here.</p>}</div></section></div><aside className="space-y-3 lg:sticky lg:top-8 lg:self-start"><h2 className="font-heading text-lg font-bold text-slate-900">Choose a package</h2>{packageOrder.map((key) => { const offer = packages[key]; return <div key={key} className={`rounded-md border p-4 ${key === "standard" ? "border-blue-300 bg-blue-50/40" : "border-slate-200"}`}><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{packageLabels[key]} package</p><h3 className="mt-1 text-sm font-bold text-slate-900">{offer.name || packageLabels[key]}</h3></div><p className="text-lg font-extrabold text-slate-950">{offer.price ? `$${offer.price}` : "Set price"}</p></div><p className="mt-2 text-xs leading-5 text-slate-600">{offer.description}</p><div className="mt-3 flex gap-4 text-[11px] font-medium text-slate-500"><span><Clock3 size={12} className="mr-1 inline" />{offer.deliveryDays || "—"} days</span><span>{offer.revisions || "—"} revisions</span></div><ul className="mt-3 space-y-1.5">{offer.features.split("\n").filter(Boolean).map((feature) => <li key={feature} className="text-xs text-slate-600"><Check size={13} className="mr-1.5 inline text-emerald-600" />{feature}</li>)}</ul><button type="button" className="mt-4 h-9 w-full rounded-md bg-primary text-xs font-bold text-white">Continue</button></div>; })}</aside></div></div></div></div>}
    </div>
  );
}
