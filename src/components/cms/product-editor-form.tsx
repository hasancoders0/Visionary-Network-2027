"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Box, Clock3, Tag, Trash2, X } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ImageGalleryField, ImageSourceField, type GalleryAsset } from "@/components/shared/image-source-field";
import { CmsPageSkeleton } from "@/components/cms/cms-page-skeleton";
import { useDeleteConfirmation } from "@/components/ui/delete-confirmation-provider";

type ProductCategory = { id: string; name: string };
const inputClass = "mt-2 h-10 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";

function toSlug(value: string) { return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function toEditableSlug(value: string) { return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+/, ""); }

export function ProductEditorForm({ mode = "create", productId }: { mode?: "create" | "edit"; productId?: string }) {
  const router = useRouter();
  const confirmDelete = useDeleteConfirmation();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [thumbnailName, setThumbnailName] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailAlt, setThumbnailAlt] = useState("");
  const [gallery, setGallery] = useState<GalleryAsset[]>([]);
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [externalUrl, setExternalUrl] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaTitleEdited, setMetaTitleEdited] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [primaryKeyword, setPrimaryKeyword] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [loading, setLoading] = useState(mode === "edit");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    dashboardFetch("/api/cms/categories?type=Products", { cache: "no-store" })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not load product categories."); if (!cancelled) setCategories(result.categories as ProductCategory[]); })
      .catch((reason: unknown) => { if (!cancelled) console.error("Could not load product categories:", reason); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    dashboardFetch(`/api/cms/products/${encodeURIComponent(productId)}`, { cache: "no-store" })
      .then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not load product."); if (cancelled) return;
        const product = result.product as Record<string, unknown>;
        setTitle(String(product.title ?? "")); setSlug(String(product.slug ?? "")); setSlugEdited(true); setSummary(String(product.summary ?? "")); setDescription(String(product.descriptionHtml ?? ""));
        setCategoryId(typeof product.categoryId === "string" ? product.categoryId : ""); setThumbnail(typeof product.thumbnailUrl === "string" ? product.thumbnailUrl : null); setThumbnailName(typeof product.thumbnailUrl === "string" ? product.thumbnailUrl.split("/").pop() ?? "" : ""); setThumbnailAlt(String(product.thumbnailAlt ?? ""));
        setPrice(product.price == null ? "" : String(product.price)); setCurrency(String(product.currency ?? "USD")); setExternalUrl(String(product.externalUrl ?? "")); setMetaTitle(String(product.metaTitle ?? "")); setMetaTitleEdited(Boolean(product.metaTitle)); setMetaDescription(String(product.metaDescription ?? "")); setPrimaryKeyword(String(product.primaryKeyword ?? "")); setStatus(product.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
        setTags(Array.isArray(product.tags) ? product.tags.filter((tag): tag is string => typeof tag === "string") : []);
        if (Array.isArray(product.gallery)) setGallery(product.gallery.filter((item): item is GalleryAsset => Boolean(item && typeof item === "object" && typeof (item as GalleryAsset).url === "string" && typeof (item as GalleryAsset).name === "string" && typeof (item as GalleryAsset).alt === "string")));
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load this product."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [productId]);

  function addTag(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault(); const value = tagInput.trim().replace(/,$/, "");
    if (value && !tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) setTags((current) => [...current, value]);
    setTagInput("");
  }

  async function uploadImage(file: File) {
    const body = new FormData(); body.set("image", file);
    const response = await dashboardFetch("/api/cms/product-media", { method: "POST", body }); const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not upload a product image."); return result.url as string;
  }

  async function persistDescriptionImages(html: string) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    for (const image of Array.from(parsed.querySelectorAll("img[src^='blob:']"))) {
      const source = image.getAttribute("src"); if (!source) continue;
      const response = await dashboardFetch(source); if (!response.ok) throw new Error("Could not read a content image. Please choose it again.");
      const blob = await response.blob(); const file = new File([blob], image.getAttribute("alt")?.trim() || "product-content-image", { type: blob.type || "image/png" }); image.setAttribute("src", await uploadImage(file));
    }
    return sanitizeRichHtml(parsed.body.innerHTML);
  }

  async function save(nextStatus: "DRAFT" | "PUBLISHED") {
    setError("");
    if (!title.trim() || !summary.trim() || !slug.trim()) { setError("Enter a product name, short summary, and URL slug before saving."); return; }
    setSaving(true);
    try {
      const thumbnailUrl = thumbnailFile ? await uploadImage(thumbnailFile) : thumbnail;
      const savedGallery = await Promise.all(gallery.map(async ({ file, ...image }) => ({ ...image, url: file ? await uploadImage(file) : image.url })));
      const payload = { title: title.trim(), slug: toSlug(slug), summary: summary.trim(), descriptionHtml: await persistDescriptionImages(description), categoryId: categoryId || null, thumbnailUrl, thumbnailAlt, gallery: savedGallery, price: price.trim(), currency, externalUrl: externalUrl.trim(), tags: [...tags, tagInput.trim()].filter(Boolean), metaTitle: metaTitle.trim(), metaDescription: metaDescription.trim(), primaryKeyword: primaryKeyword.trim(), status: nextStatus };
      const response = await dashboardFetch(mode === "edit" && productId ? `/api/cms/products/${encodeURIComponent(productId)}` : "/api/cms/products", { method: mode === "edit" ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not save this product.");
      router.push("/cms/products"); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save this product."); }
    finally { setSaving(false); }
  }

  async function removeProduct() {
    if (!productId || !await confirmDelete({ title: "Delete product?", description: `“${title}” will be permanently deleted. This cannot be undone.`, confirmLabel: "Delete product" })) return;
    setError(""); setDeleting(true);
    try { const response = await dashboardFetch(`/api/cms/products/${encodeURIComponent(productId)}`, { method: "DELETE" }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not delete this product."); router.push("/cms/products"); router.refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this product."); }
    finally { setDeleting(false); }
  }

  const validSlug = Boolean(slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug));
  const heading = mode === "edit" ? "Edit product" : "New product";

  if (loading) return <CmsPageSkeleton mode="form"/>;

  return <WorkspacePageLayout className="product-editor-form" icon={<Box size={18}/>} title={heading} headerAction={<span className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-600"><Clock3 size={14}/>Save changes when ready</span>} panelPaddingClassName="p-5 sm:p-6" rightPanelLabel="Product publishing and search settings"
    leftPanel={<form onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void save("DRAFT"); }} className="space-y-0">
      <section className="border-b border-slate-200 pb-8"><Step number="01" title="Product details"/><label className={`mt-5 block ${labelClass}`}>Product name <Required/><input required value={title} onChange={(event) => { const value = event.target.value; setTitle(value); if (!slugEdited) setSlug(toSlug(value)); if (!metaTitleEdited) setMetaTitle(value); }} className={inputClass} placeholder="For example: Website analytics toolkit"/></label><label className={`mt-4 block ${labelClass}`}>Short summary <Required/><textarea required value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={240} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-2.5 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Explain what the digital product helps the customer do."/><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{summary.length}/240</span></label></section>
      <section className="border-b border-slate-200 py-8"><Step number="02" title="Product description"/><div className="mt-4"><RichContentEditor value={description} onChange={setDescription}/></div></section>
      <section className="border-b border-slate-200 py-8"><Step number="03" title="Price and external link"/><p className="mt-2 text-xs text-slate-500">Add a price if useful and link customers to your product page or download. Checkout happens on the external site.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Price <input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className={inputClass} placeholder="Optional"/></label><label className={labelClass}>Currency<select value={currency} onChange={(event) => setCurrency(event.target.value)} className={inputClass}><option value="USD">USD — US Dollar</option><option value="EUR">EUR — Euro</option><option value="GBP">GBP — Pound Sterling</option><option value="BDT">BDT — Bangladeshi Taka</option><option value="AED">AED — UAE Dirham</option></select></label></div><label className={`mt-4 block ${labelClass}`}>External product link<input type="url" value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} className={inputClass} placeholder="https://your-store.com/product"/><span className="mt-1 block text-[11px] font-normal text-slate-400">Link to purchase or access the product; no payment is collected here.</span></label></section>
    </form>}
    rightPanel={<aside className="space-y-6">
      <section className="border-b border-slate-200 pb-6"><h2 className="font-heading text-sm font-bold text-slate-900">Publishing</h2><div className="mt-4 grid gap-2"><button type="button" disabled={saving || deleting || loading} onClick={() => void save("DRAFT")} className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-xs font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save draft"}</button><button type="button" disabled={saving || deleting || loading} onClick={() => void save("PUBLISHED")} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 disabled:opacity-60">{saving ? "Saving…" : "Publish product"}<ArrowUpRight size={14}/></button></div>{mode === "edit" && <button type="button" disabled={saving || deleting} onClick={() => void removeProduct()} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"><Trash2 size={14}/>{deleting ? "Deleting…" : "Delete product"}</button>}{error && <p role="alert" className="mt-3 text-xs font-medium leading-5 text-rose-700">{error}</p>}<p className="mt-3 text-[11px] text-slate-400">Status: {status === "PUBLISHED" ? "Published" : "Draft"}</p></section>
      <section className="border-b border-slate-200 pb-6"><label className={labelClass}>Product category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputClass}><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label></section>
      <section className="border-b border-slate-200 pb-6"><h2 className="font-heading text-base font-bold text-slate-900">Product images</h2><div className="mt-4 space-y-4"><ImageSourceField allowLibrary title="Product cover image" value={thumbnail} name={thumbnailName} onChange={(url, name, file) => { setThumbnail(url); setThumbnailName(name); setThumbnailFile(file); }} recommendations={["1200 × 750 px (8:5)"]} compact/><label className={`block ${labelClass}`}>Image alt text<input value={thumbnailAlt} onChange={(event) => setThumbnailAlt(event.target.value)} className={inputClass} placeholder="Describe the image for accessibility"/></label><ImageGalleryField images={gallery} onChange={setGallery} recommendations={["1600 × 1200 px (4:3)"]} compact/></div></section>
      <section className="border-b border-slate-200 pb-6"><h2 className="font-heading text-sm font-bold text-slate-900">Search optimization</h2><label className={`mt-4 block ${labelClass}`}>URL slug <Required/><div className="mt-2 flex h-10 items-center overflow-hidden rounded-md border border-slate-200 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"><span className="shrink-0 bg-slate-50 px-3 text-xs text-slate-400">/products/</span><input required value={slug} onChange={(event) => { setSlug(toEditableSlug(event.target.value)); setSlugEdited(true); }} onBlur={() => setSlug(toSlug(slug))} className="h-full min-w-0 flex-1 border-0 px-2 text-sm outline-none" placeholder="product-url"/></div><span className="mt-1 flex justify-between text-[11px] font-normal text-slate-400">{slugEdited ? "Custom slug" : "Generated from name"}{slugEdited && <button type="button" onClick={() => { setSlug(toSlug(title)); setSlugEdited(false); }} className="font-semibold text-primary">Use name</button>}</span></label><label className={`mt-4 block ${labelClass}`}>Meta title<input value={metaTitle} onChange={(event) => { setMetaTitle(event.target.value); setMetaTitleEdited(true); }} maxLength={70} className={inputClass} placeholder="Search result title"/><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaTitle.length}/70</span></label><label className={`mt-4 block ${labelClass}`}>Meta description<textarea value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={170} rows={2} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Describe this product for search results."/><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{metaDescription.length}/170</span></label><label className={`mt-4 block ${labelClass}`}>Primary keyword<input value={primaryKeyword} onChange={(event) => setPrimaryKeyword(event.target.value)} className={inputClass} placeholder="Main search phrase"/></label><div className="mt-4"><label className={labelClass}>Tags</label><div className="mt-2 flex min-h-10 flex-wrap items-center gap-2 rounded-md border border-slate-200 px-3 py-2">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700"><Tag size={11}/>{tag}<button type="button" aria-label={`Remove ${tag}`} onClick={() => setTags((current) => current.filter((item) => item !== tag))}><X size={12}/></button></span>)}<input value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={addTag} className="min-w-24 flex-1 border-0 py-1 text-xs outline-none" placeholder="Add tag and press Enter"/></div></div></section>
      <section><h2 className="font-heading text-sm font-bold text-slate-900">Search preview</h2><div className="mt-3 rounded-md bg-slate-50 p-3"><p className="truncate text-[11px] text-emerald-700">visionarynetwork.com/products/{slug || "your-product"}</p><p className="mt-1 line-clamp-2 text-sm font-medium text-blue-800">{metaTitle || title || "Your product name"}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{metaDescription || summary || "Your product summary will appear here."}</p></div><div className="mt-3 flex items-center justify-between text-xs"><span className="text-slate-500">Slug status</span><span className={`font-semibold ${validSlug ? "text-emerald-700" : "text-amber-700"}`}>{validSlug ? "Looks good" : "Add a valid slug"}</span></div></section>
    </aside>}
  />;
}

function Step({ number, title }: { number: string; title: string }) { return <div className="flex items-center gap-3"><span className="text-base font-bold text-slate-400">{number}</span><span aria-hidden="true" className="h-7 w-px bg-slate-200"/><h2 className="font-heading text-base font-bold text-slate-900">{title}</h2></div>; }
function Required() { return <span className="text-rose-500"> *</span>; }

