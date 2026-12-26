"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Box, Plus, Pencil } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { CmsPageSkeleton } from "@/components/cms/cms-page-skeleton";

type CmsProduct = { id: string; title: string; slug: string; summary: string; price: string | number | null; currency: string | null; externalUrl: string | null; status: string; updatedAt: string; category: { name: string } | null };
function statusLabel(status: string) { return status === "PUBLISHED" ? "Published" : status === "ARCHIVED" ? "Archived" : "Draft"; }

export function CmsProductsDirectory() {
  const [products, setProducts] = useState<CmsProduct[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    dashboardFetch("/api/cms/products", { cache: "no-store" }).then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not load products."); if (!cancelled) { const records = result.products as CmsProduct[]; setProducts(records); setSelectedId(records[0]?.id ?? ""); } }).catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load products."); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
  const selected = products.find((product) => product.id === selectedId) ?? products[0];
  const columns = useMemo<DataTableColumn<CmsProduct>[]>(() => [
    { id: "title", header: "Name", cell: (product) => <span className="font-semibold text-slate-900">{product.title}</span>, sortValue: (product) => product.title, searchValue: (product) => `${product.title} ${product.slug}` },
    { id: "category", header: "Category", cell: (product) => product.category?.name ?? "—", sortValue: (product) => product.category?.name ?? "", searchValue: (product) => product.category?.name ?? "" },
    { id: "status", header: "Status", cell: (product) => <span className={`inline-flex rounded px-2 py-1 text-[10px] font-semibold ${product.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : product.status === "ARCHIVED" ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-primary"}`}>{statusLabel(product.status)}</span>, sortValue: (product) => product.status, searchValue: (product) => statusLabel(product.status) },
    { id: "updatedAt", header: "Updated", cell: (product) => <span className="whitespace-nowrap text-slate-500">{new Date(product.updatedAt).toLocaleDateString()}</span>, sortValue: (product) => product.updatedAt },
    { id: "actions", header: "Action", cell: (product) => <Link href={`/cms/products/${encodeURIComponent(product.id)}/edit`} onClick={(event) => event.stopPropagation()} aria-label={`Edit ${product.title}`} title="Edit product" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-primary"><Pencil size={14}/></Link>, className: "w-20 text-right" },
  ], []);
  if (loading) return <CmsPageSkeleton/>;
  return <div className="workspace-directory-layout space-y-5"><WorkspacePageLayout icon={<Box size={18}/>} title="Products" description="Manage digital products and external product links." headerAction={<Link href="/cms/products/new" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>New product</Link>} leftPanel={<div className="min-h-[520px]">{error ? <p role="alert" className="py-8 text-center text-xs text-rose-700">{error}</p> : <DataTable rows={products} columns={columns} getRowId={(product) => product.id} selectedRowId={selected?.id} onRowSelect={(product) => setSelectedId(product.id)} searchPlaceholder="Search products" loading={loading} title="Products directory" emptyTitle="No products yet" emptyDescription="Digital product records will appear here when added." variant="plain"/>}</div>} rightPanel={<div className="min-h-[520px]">{selected ? <div className="space-y-5"><div className="border-b border-slate-100 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Product details</p><h2 className="mt-1 font-heading text-lg font-bold text-slate-900">{selected.title}</h2><p className="mt-1 text-xs text-slate-500">{selected.category?.name ?? "Uncategorized product"}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p><p className="mt-1 text-sm font-semibold text-slate-800">{statusLabel(selected.status)}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Summary</p><p className="mt-1 text-sm leading-6 text-slate-600">{selected.summary}</p></div>{selected.price != null && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Price</p><p className="mt-1 text-sm font-semibold text-slate-800">{Number(selected.price).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })} {selected.currency ?? "USD"}</p></div>}{selected.externalUrl && <a href={selected.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-primary">External product page <ArrowUpRight size={13}/></a>}</div> : <div className="flex min-h-[520px] flex-col items-center justify-center text-center"><span className="flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><Box size={17}/></span><p className="mt-3 text-sm font-bold text-slate-800">Select a product</p><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Choose a product from the directory to review its details.</p></div>}</div>} rightPanelLabel="Selected product details"/></div>;
}
