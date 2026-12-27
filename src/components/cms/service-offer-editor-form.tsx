"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowUpRight, BriefcaseBusiness, Check, Clock3, Eye, Plus, Tag, Trash2, X } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { CmsPageSkeleton } from "@/components/cms/cms-page-skeleton";
import { ImageGalleryField, ImageSourceField, type GalleryAsset } from "@/components/shared/image-source-field";
import { useDeleteConfirmation } from "@/components/ui/delete-confirmation-provider";

type PackageKey = "basic" | "standard" | "premium";
type OfferPackage = { name: string; description: string; price: string; deliveryDays: string; revisions: string; features: string };
type FaqItem = { id: number; question: string; answer: string };
type ServiceCategory = { id: string; name: string };

const packageOrder: PackageKey[] = ["basic", "standard", "premium"];
const packageLabels: Record<PackageKey, string> = { basic: "Basic", standard: "Standard", premium: "Premium" };
const defaultPackages: Record<PackageKey, OfferPackage> = {
  basic: { name: "Starter", description: "A focused starting point for smaller needs.", price: "", deliveryDays: "3", revisions: "1", features: "Core deliverable\nOne project milestone" },
  standard: { name: "Growth", description: "More room for a complete solution.", price: "", deliveryDays: "5", revisions: "2", features: "Everything in Starter\nExpanded scope\nProgress update" },
  premium: { name: "Complete", description: "A thorough package with added support.", price: "", deliveryDays: "7", revisions: "3", features: "Everything in Growth\nFull project scope\nPriority support" },
};
const inputClass = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

function toSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function toEditableSlug(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, "");
}

function requirementsToLines(value: unknown) {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string").join("\n");
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === "string").join("\n");
  } catch {}
  return value;
}

export function ServiceOfferEditorForm({ mode = "create", serviceId }: { mode?: "create" | "edit"; serviceId?: string }) {
  const router = useRouter();
  const confirmDelete = useDeleteConfirmation();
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
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailAlt, setThumbnailAlt] = useState("");
  const [gallery, setGallery] = useState<GalleryAsset[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [requirements, setRequirements] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaTitleEdited, setMetaTitleEdited] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [loadingService, setLoadingService] = useState(mode === "edit");
  const [loadingError, setLoadingError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!serviceId) return;
    let cancelled = false;
    dashboardFetch(`/api/cms/services/${encodeURIComponent(serviceId)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load service.");
        if (cancelled) return;
        const record = result.service as Record<string, unknown>;
        setTitle(String(record.title ?? ""));
        setSlug(String(record.slug ?? ""));
        setSlugEdited(true);
        setSummary(String(record.summary ?? ""));
        setDescription(String(record.descriptionHtml ?? ""));
        setThumbnail(typeof record.thumbnailUrl === "string" ? record.thumbnailUrl : null);
        setThumbnailName(typeof record.thumbnailUrl === "string" ? record.thumbnailUrl.split("/").pop() ?? "" : "");
        setCategoryId(typeof record.categoryId === "string" ? record.categoryId : "");
        setFeatured(record.featured === true);
        setThumbnailAlt(String(record.thumbnailAlt ?? ""));
        setRequirements(requirementsToLines(record.requirements));
        setMetaTitle(String(record.metaTitle ?? ""));
        setMetaTitleEdited(Boolean(record.metaTitle));
        setMetaDescription(String(record.metaDescription ?? ""));
        setPrimaryKeyword(String(record.primaryKeyword ?? ""));
        setTags(Array.isArray(record.tags) ? record.tags.filter((item): item is string => typeof item === "string") : []);
        if (Array.isArray(record.gallery)) setGallery(record.gallery.filter((item): item is GalleryAsset => Boolean(item && typeof item === "object" && typeof (item as GalleryAsset).url === "string" && typeof (item as GalleryAsset).name === "string" && typeof (item as GalleryAsset).alt === "string")));
        if (record.packages && typeof record.packages === "object") setPackages({ ...defaultPackages, ...(record.packages as Partial<typeof defaultPackages>) });
        if (Array.isArray(record.faqs)) {
          const loadedFaqs = record.faqs.filter((item): item is { question: string; answer: string } => Boolean(item && typeof item === "object" && typeof (item as { question?: unknown }).question === "string" && typeof (item as { answer?: unknown }).answer === "string")).map((item, index) => ({ id: index + 1, ...item }));
          if (loadedFaqs.length) { setFaqs(loadedFaqs); setNextFaqId(loadedFaqs.length + 1); }
        }
      })
      .catch((reason: unknown) => { if (!cancelled) { console.error("Could not load service for editing:", reason); setLoadingError(reason instanceof Error ? reason.message : "Could not load this service."); } })
      .finally(() => { if (!cancelled) setLoadingService(false); });
    return () => { cancelled = true; };
  }, [serviceId]);

  useEffect(() => {
    let cancelled = false;
    dashboardFetch("/api/cms/categories?type=Services", { cache: "no-store" })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not load categories."); if (!cancelled) setCategories(result.categories as ServiceCategory[]); })
      .catch((reason: unknown) => { if (!cancelled) console.error("Could not load service categories:", reason); });
    return () => { cancelled = true; };
  }, []);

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveService("DRAFT");
  }

  async function uploadServiceImage(file: File) {
    const body = new FormData();
    body.set("image", file);
    const response = await dashboardFetch("/api/cms/service-media", { method: "POST", body });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not upload a service image.");
    return result.url as string;
  }

  async function persistRichContentImages(html: string) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    for (const image of Array.from(parsed.querySelectorAll("img[src^='blob:']"))) {
      const source = image.getAttribute("src");
      if (!source) continue;
      const response = await dashboardFetch(source);
      if (!response.ok) throw new Error("Could not read a content image. Please choose it again.");
      const blob = await response.blob();
      const file = new File([blob], image.getAttribute("alt")?.trim() || "service-content-image", { type: blob.type || "image/png" });
      image.setAttribute("src", await uploadServiceImage(file));
    }
    return sanitizeRichHtml(parsed.body.innerHTML);
  }

  async function saveService(status: "DRAFT" | "PUBLISHED") {
    setSaveError("");
    if (!title.trim() || !summary.trim()) { setSaveError("Enter a service title and short summary before saving."); return; }
    setIsSaving(true);
    try {
      const thumbnailUrl = thumbnailFile ? await uploadServiceImage(thumbnailFile) : thumbnail;
      const savedGallery = await Promise.all(gallery.map(async ({ file, ...image }) => ({ ...image, url: file ? await uploadServiceImage(file) : image.url })));
      const payload = { title: title.trim(), slug: toSlug(slug), summary: summary.trim(), descriptionHtml: await persistRichContentImages(description), categoryId: categoryId || null, thumbnailUrl, thumbnailAlt, gallery: savedGallery, packages, faqs: faqs.filter((faq) => faq.question.trim() || faq.answer.trim()).map(({ question, answer }) => ({ question: question.trim(), answer: answer.trim() })), requirements: requirements.split("\n").map((line) => line.trim()).filter(Boolean), tags: [...tags, tagInput.trim()].filter(Boolean), metaTitle, metaDescription, primaryKeyword, featured, status };
      const response = await dashboardFetch(mode === "edit" && serviceId ? `/api/cms/services/${encodeURIComponent(serviceId)}` : "/api/cms/services", { method: mode === "edit" ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this service.");
      router.push("/cms/services");
      router.refresh();
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : "Could not save this service.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteService() {
    if (!serviceId || !await confirmDelete({ title: "Delete service?", description: `“${title}” will be permanently deleted. This cannot be undone.`, confirmLabel: "Delete service" })) return;
    setSaveError("");
    setIsDeleting(true);
    try {
      const response = await dashboardFetch(`/api/cms/services/${encodeURIComponent(serviceId)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this service.");
      router.push("/cms/services");
      router.refresh();
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : "Could not delete this service.");
    } finally {
      setIsDeleting(false);
    }
  }

  const isValidSlug = Boolean(slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug));

  if (loadingService) return <CmsPageSkeleton mode="form"/>;
  if (loadingError) return <div className="rounded-md border border-slate-200 bg-white px-5 py-8"><p role="alert" className="text-sm font-semibold text-rose-700">{loadingError}</p><div className="mt-4"><button type="button" onClick={() => window.location.reload()} className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-white">Try again</button></div></div>;

  return (
    <>
      <form onSubmit={handleSubmit} className="service-editor-form project-detail-layout">
        <WorkspacePageLayout
          className="service-editor-layout"
          icon={<BriefcaseBusiness size={18} />}
          title={mode === "edit" ? "Edit service" : "New service"}
          headerAction={<span className="inline-flex w-fit items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600"><Clock3 size={14} />Save changes when ready</span>}
          leftPanelClassName="min-h-[520px] lg:min-h-[720px]"
          rightPanelClassName="flex flex-col"
          rightPanelLabel="Service publishing and search settings"
          leftPanel={<div className="space-y-6">
            <section className="border-b border-slate-200 pb-8">
            <div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">01</span><span aria-hidden="true" className="h-7 w-px bg-slate-200" /><h3 className="font-heading text-base font-bold text-slate-900">Service details</h3></div>
            <label className={`mt-5 block ${labelClass}`}>Service title <span className="text-rose-500">*</span><input required value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!slugEdited) setSlug(toSlug(value)); if (!metaTitleEdited) setMetaTitle(value); }} className={inputClass} placeholder="Example: Build a conversion-focused business website" /></label>
            <label className={`mt-4 block ${labelClass}`}>Short summary <span className="text-rose-500">*</span><textarea required value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={240} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Explain the outcome clients can expect." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{summary.length}/240</span></label>
          </section>
            <section className="border-b border-slate-200 pb-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">02</span><span aria-hidden="true" className="h-7 w-px bg-slate-200" /><h3 className="font-heading text-base font-bold text-slate-900">What this service includes</h3></div></div><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Rich content</span></div>
            <div className="mt-5"><RichContentEditor value={description} onChange={setDescription} /></div>
          </section>
            <section className="border-b border-slate-200 pb-8">
            <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">03</span><span aria-hidden="true" className="h-7 w-px bg-slate-200" /><h3 className="font-heading text-base font-bold text-slate-900">Pricing packages</h3></div></div><span className="rounded-md bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary">3 tiers</span></div>
            <div className="mt-5 grid gap-4 lg:grid-cols-3">{packageOrder.map((key) => {
              const offer = packages[key];
              return <div key={key} className={`rounded-md border p-4 ${key === "standard" ? "border-blue-200 bg-blue-50/30" : "border-slate-200 bg-white"}`}><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">{packageLabels[key]}</span>{key === "standard" && <span className="rounded bg-blue-100 px-2 py-1 text-[9px] font-bold text-blue-700">POPULAR</span>}</div><label className={`mt-3 block ${labelClass}`}>Package name<input value={offer.name} onChange={(event) => updatePackage(key, "name", event.target.value)} className={inputClass} /></label><label className={`mt-3 block ${labelClass}`}>Short description<textarea value={offer.description} onChange={(event) => updatePackage(key, "description", event.target.value)} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3 py-2.5 text-xs leading-5 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label><label className={`mt-3 block ${labelClass}`}>Price (USD)<div className="mt-2 flex h-10 items-center rounded-md border border-slate-200 bg-white px-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="text-sm text-slate-400">$</span><input type="number" min="0" step="1" value={offer.price} onChange={(event) => updatePackage(key, "price", event.target.value)} className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm text-slate-800 outline-none" placeholder="0" /></div></label><div className="mt-3 grid grid-cols-2 gap-2"><label className={labelClass}>Delivery days<input type="number" min="1" value={offer.deliveryDays} onChange={(event) => updatePackage(key, "deliveryDays", event.target.value)} className={inputClass} /></label><label className={labelClass}>Revisions<input type="number" min="0" value={offer.revisions} onChange={(event) => updatePackage(key, "revisions", event.target.value)} className={inputClass} /></label></div><label className={`mt-3 block ${labelClass}`}>What&apos;s included<textarea value={offer.features} onChange={(event) => updatePackage(key, "features", event.target.value)} rows={5} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3 py-2.5 text-xs leading-5 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Add one feature per line" /><span className="mt-1 block text-[10px] font-normal text-slate-400">Enter one feature per line.</span></label></div>;
            })}</div>
          </section>
            <section className="border-b border-slate-200 pb-8">
            <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">04</span><span aria-hidden="true" className="h-7 w-px bg-slate-200" /><h3 className="font-heading text-base font-bold text-slate-900">Frequently asked questions</h3></div></div><button type="button" onClick={addFaq} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><Plus size={14} />Add FAQ</button></div>
            <div className="mt-4 space-y-2">{faqs.map((faq, index) => <div key={faq.id} className="rounded-md border border-slate-200 bg-slate-50/50 p-3"><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Question {index + 1}</span>{faqs.length > 1 && <button type="button" onClick={() => setFaqs((current) => current.filter((item) => item.id !== faq.id))} aria-label={`Remove question ${index + 1}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>}</div><label className={`block ${labelClass}`}>Question<input value={faq.question} onChange={(event) => updateFaq(faq.id, "question", event.target.value)} className={inputClass} placeholder="What do you need from me to get started?" /></label><label className={`mt-2 block ${labelClass}`}>Answer<textarea value={faq.answer} onChange={(event) => updateFaq(faq.id, "answer", event.target.value)} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-2.5 text-sm leading-6 text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Write a clear, helpful answer." /></label></div>)}</div>
          </section>
            <section className="pb-8">
            <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">05</span><span aria-hidden="true" className="h-7 w-px bg-slate-200" /><h3 className="font-heading text-base font-bold text-slate-900">What you need from the client</h3></div><button type="button" onClick={() => setRequirements((current) => [...current.split("\n").filter((line) => line.trim()), ""].join("\n"))} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"><Plus size={14} />Add item</button></div><div className="mt-4 space-y-2">{(requirements ? requirements.split("\n") : [""]).map((item, index, items) => <div key={index} className="flex items-center gap-2"><input aria-label={`Client requirement ${index + 1}`} value={item} onChange={(event) => setRequirements(items.map((current, currentIndex) => currentIndex === index ? event.target.value : current).join("\n"))} className={inputClass} placeholder="For example: project goals" />{items.length > 1 && <button type="button" onClick={() => setRequirements(items.filter((_, currentIndex) => currentIndex !== index).join("\n"))} aria-label={`Remove requirement ${index + 1}`} className="mt-2 rounded p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>}</div>)}</div>
          </section>
          </div>}
          rightPanel={<aside className="space-y-6">
            <section className="border-b border-slate-200 pb-8"><h3 className="font-heading text-sm font-bold text-slate-900">Publishing</h3><label className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-600"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} className="size-4 accent-blue-600" />Feature this service</label><div className="mt-5 grid gap-2"><button type="button" disabled={isSaving} onClick={() => void saveService("DRAFT")} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60">{isSaving ? "Saving…" : "Save draft"}</button><button type="button" disabled={isSaving} onClick={() => void saveService("PUBLISHED")} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 disabled:cursor-wait disabled:opacity-60">{isSaving ? "Saving…" : "Publish service"}<ArrowUpRight size={14} /></button></div>{mode === "edit" && <button type="button" disabled={isSaving || isDeleting} onClick={() => void deleteService()} className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-rose-200 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"><Trash2 size={14} />{isDeleting ? "Deleting…" : "Delete service"}</button>}{saveError && <p role="alert" className="mt-3 text-xs font-medium leading-5 text-rose-700">{saveError}</p>}</section>
            <section className="border-b border-slate-200 pb-6">
              <label className={labelClass}>Service category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputClass}><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            </section>
            <section className="border-b border-slate-200 pb-8">
            <h3 className="font-heading text-base font-bold text-slate-900">Service thumbnail and gallery</h3>
            <div className="mt-5 space-y-4">
              <ImageSourceField allowLibrary title="Service cover image" value={thumbnail} name={thumbnailName} onChange={(url, name, file) => { setThumbnail(url); setThumbnailName(name); setThumbnailFile(file); }} recommendations={["1600 × 900 px (16:9)"]} compact />
              <label className={`block max-w-2xl ${labelClass}`}>Cover image alt text<input value={thumbnailAlt} onChange={(event) => setThumbnailAlt(event.target.value)} className={inputClass} placeholder="Describe the image for accessibility" /></label>
            </div>
            <ImageGalleryField images={gallery} onChange={setGallery} recommendations={["1600 × 900 px (16:9)"]} compact />
          </section>
            <section className="border-b border-slate-200 pb-8">
            <h3 className="font-heading text-base font-bold text-slate-900">Search optimization</h3><div className="mt-5 space-y-4"><div className={labelClass}><label htmlFor="service-slug">URL slug <span className="text-rose-500">*</span></label><div className="mt-2 flex h-10 items-center overflow-hidden rounded-md border border-slate-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="shrink-0 bg-slate-50 px-3 text-xs text-slate-400">/services/</span><input id="service-slug" required value={slug} onChange={(event) => { setSlug(toEditableSlug(event.target.value)); setSlugEdited(true); }} onBlur={() => setSlug((current) => toSlug(current))} className="h-full min-w-0 flex-1 border-0 px-2 text-sm text-slate-800 outline-none" placeholder="service-url" /></div><span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-normal text-slate-400">{slugEdited ? "Custom slug" : "Generated from title"}{slugEdited && <button type="button" onClick={() => { setSlug(toSlug(title)); setSlugEdited(false); }} className="font-semibold text-primary hover:text-primary-hover">Use title</button>}</span></div><label className={`block ${labelClass}`}>Meta title<input value={metaTitle} onChange={(event) => { setMetaTitle(event.target.value); setMetaTitleEdited(true); }} maxLength={70} className={inputClass} placeholder="Search result title" /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaTitle.length}/70 characters</span></label><label className={`block ${labelClass}`}>Meta description<textarea value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={170} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-2.5 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Explain the value of this service in search results." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaDescription.length}/170 characters</span></label><label className={`block ${labelClass}`}>Primary keyword<input value={primaryKeyword} onChange={(event) => setPrimaryKeyword(event.target.value)} className={inputClass} placeholder="Main search phrase" /></label><div><label htmlFor="service-tags" className={labelClass}>Tags</label><div className="mt-2 flex min-h-10 flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700"><Tag size={11} />{tag}<button type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} aria-label={`Remove ${tag}`} className="ml-0.5 text-blue-500 hover:text-blue-900"><X size={12} /></button></span>)}<input id="service-tags" value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={addTag} className="min-w-32 flex-1 border-0 py-1 text-xs outline-none placeholder:text-slate-400" placeholder="Type a tag and press Enter" /></div></div></div>
          </section>
            <section className="border-b border-slate-200 pb-8"><div className="flex items-center gap-2"><Eye size={16} className="text-primary" /><h3 className="font-heading text-sm font-bold text-slate-900">Search preview</h3></div><div className="mt-4 rounded-md border border-slate-100 bg-slate-50/70 p-4"><p className="truncate text-[11px] text-emerald-700">visionarynetwork.com/services/{slug || "your-service"}</p><p className="mt-1 line-clamp-2 text-base font-medium leading-5 text-blue-800">{metaTitle || title || "Your service title"}</p><p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-600">{metaDescription || summary || "Your service summary will appear here."}</p></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500">Slug status</span><span className={`font-semibold ${isValidSlug ? "text-emerald-700" : "text-amber-700"}`}>{isValidSlug ? "Looks good" : "Add a valid slug"}</span></div></section>
          </aside>}
        />
      </form>

    </>
  );
}

