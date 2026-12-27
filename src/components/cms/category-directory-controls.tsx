"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const contentTypes = ["Blogs", "Services", "Products", "Tools"] as const;
type CategoryType = (typeof contentTypes)[number];
type Category = { id: string; name: string; slug: string; usageCount: number };

function useCategoryType() {
  const [activeType, setActiveType] = useState<CategoryType>("Blogs");
  useEffect(() => {
    const syncType = () => {
      const value = new URLSearchParams(window.location.search).get("type");
      const match = contentTypes.find((type) => type.toLowerCase() === value?.toLowerCase());
      if (match) setActiveType(match);
    };
    syncType();
    window.addEventListener("category-type-change", syncType);
    return () => window.removeEventListener("category-type-change", syncType);
  }, []);
  const selectType = useCallback((type: CategoryType) => {
    setActiveType(type);
    window.history.pushState(null, "", `/cms/categories?type=${type.toLowerCase()}`);
    window.dispatchEvent(new Event("category-type-change"));
  }, []);
  return [activeType, selectType] as const;
}

export function CategoryDirectoryTable() {
  const [activeType] = useCategoryType();
  const [categories, setCategories] = useState<Category[]>([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [loadedType, setLoadedType] = useState<string | null>(null);
  const loading = loadedType !== activeType;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    let cancelled = false;
    dashboardFetch(`/api/cms/categories?type=${activeType}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load categories.");
        if (!cancelled) { setCategories(data.categories); setError(""); }
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load categories."); })
      .finally(() => { if (!cancelled) setLoadedType(activeType); });
    return () => { cancelled = true; };
  }, [activeType]);

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/cms/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, type: activeType }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the category.");
      setCategories((current) => [...current, { ...data.category, usageCount: 0 }].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setAdding(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the category.");
    } finally {
      setSaving(false);
    }
  }

  async function updateCategory(category: Category) {
    if (!editName.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/cms/categories", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: category.id, name: editName, type: activeType }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update the category.");
      setCategories((current) => current.map((item) => item.id === category.id ? { ...item, ...data.category } : item).sort((a, b) => a.name.localeCompare(b.name)));
      setEditingId(null);
      setEditName("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update the category.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/cms/categories", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: category.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the category.");
      setCategories((current) => current.filter((item) => item.id !== category.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the category.");
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  }

  const columns: DataTableColumn<Category>[] = [{
    id: "name",
    header: "Category",
    cell: (category) => editingId === category.id
      ? <div className="flex items-center gap-2"><input autoFocus value={editName} onChange={(event) => setEditName(event.target.value)} aria-label="Edit category name" className="h-8 min-w-0 rounded border border-slate-200 px-2 text-xs outline-none focus:border-primary"/><button type="button" disabled={!editName.trim() || saving} onClick={() => void updateCategory(category)} aria-label="Save category name" className="text-primary disabled:opacity-40"><Check size={15}/></button><button type="button" onClick={() => setEditingId(null)} aria-label="Cancel edit" className="text-slate-400"><X size={15}/></button></div>
      : <span className="font-semibold text-slate-900">{category.name}</span>,
    sortValue: (category) => category.name,
    searchValue: (category) => `${category.name} ${category.slug}`,
  }, {
    id: "usage",
    header: "Used by",
    cell: (category) => <span>{category.usageCount}</span>,
    sortValue: (category) => category.usageCount,
    className: "w-28",
  }, {
    id: "actions",
    header: "",
    cell: (category) => <div className="flex justify-end gap-1"><button type="button" onClick={() => { setEditingId(category.id); setEditName(category.name); }} aria-label={`Edit ${category.name}`} title="Edit category" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-primary"><Pencil size={14}/></button><button type="button" onClick={() => setDeleteTarget(category)} aria-label={`Delete ${category.name}`} title="Delete category" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14}/></button></div>,
    className: "w-24",
  }];

  const inlineRow = adding ? <tr>
    <td className="px-4 py-2.5">
      <form onSubmit={saveCategory} className="flex items-center gap-2">
        <input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} aria-label="Category name" placeholder="Enter category name" className="h-9 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
        <button disabled={saving || !name.trim()} type="submit" aria-label="Save category" title="Save category" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-white disabled:opacity-50">{saving ? <span className="size-4 animate-spin rounded-full border-2 border-white border-r-transparent"/> : <Check size={16}/>}</button>
        <button type="button" onClick={() => { setAdding(false); setName(""); }} aria-label="Cancel adding category" title="Cancel" className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50"><X size={16}/></button>
      </form>
    </td>
  </tr> : null;

  return <div>
    <DataTable
      rows={categories}
      columns={columns}
      getRowId={(category) => category.id}
      title="Categories list"
      searchPlaceholder={`Search ${activeType.toLowerCase()} categories`}
     
      loading={loading}
      variant="plain"
      emptyTitle={`No ${activeType.toLowerCase()} categories yet`}
      emptyDescription="Add a category with the plus button to get started."
      inlineRow={inlineRow}
      toolbarLeadingAction={<button type="button" onClick={() => { setAdding((current) => !current); setName(""); setError(""); }} aria-label={adding ? "Cancel adding category" : `Add ${activeType.toLowerCase()} category`} title={adding ? "Cancel" : `Add ${activeType.toLowerCase()} category`} className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-white transition hover:bg-primary-hover">{adding ? <X size={17}/> : <Plus size={17}/>}</button>}
    />
    {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
    <ConfirmDialog open={Boolean(deleteTarget)} title="Delete category?" description={`“${deleteTarget?.name ?? ""}” will be permanently deleted. This cannot be undone.`} confirmLabel="Delete category" busy={saving} onCancel={() => setDeleteTarget(null)} onConfirm={() => { if (deleteTarget) void deleteCategory(deleteTarget); }}/>
  </div>;
}

export function CategoryTypeTabs() {
  const [activeType, setActiveType] = useCategoryType();
  return <div role="tablist" aria-label="Category content type" aria-orientation="vertical" className="flex flex-col gap-1">
    {contentTypes.map((type) => <button key={type} type="button" role="tab" aria-selected={activeType === type} onClick={() => setActiveType(type)} className={`rounded-md px-3 py-3 text-left text-xs font-semibold transition ${activeType === type ? "bg-blue-50 text-primary" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>{type}</button>)}
  </div>;
}
