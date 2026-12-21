"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, ExternalLink, Pencil, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type CmsService = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  status: string;
  updatedAt: string;
  category: { name: string } | null;
  _count: { products: number; projects: number; opportunities: number; leads: number };
};

function statusLabel(status: string) {
  return status === "PUBLISHED" ? "Published" : status === "ARCHIVED" ? "Archived" : "Draft";
}

export function CmsServicesDirectory() {
  const [services, setServices] = useState<CmsService[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/cms/services", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load services.");
        if (!cancelled) {
          const records = data.services as CmsService[];
          setServices(records);
          setSelectedId(records[0]?.id ?? "");
        }
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load services."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const selected = services.find((service) => service.id === selectedId) ?? services[0];
  const columns = useMemo<DataTableColumn<CmsService>[]>(() => [
    { id: "title", header: "Name", cell: (service) => <span className="font-semibold text-slate-900">{service.title}</span>, sortValue: (service) => service.title, searchValue: (service) => `${service.title} ${service.slug}` },
    { id: "category", header: "Category", cell: (service) => service.category?.name ?? "—", sortValue: (service) => service.category?.name ?? "", searchValue: (service) => service.category?.name ?? "" },
    { id: "status", header: "Status", cell: (service) => <span className={`inline-flex rounded px-2 py-1 text-[10px] font-semibold ${service.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : service.status === "ARCHIVED" ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-primary"}`}>{statusLabel(service.status)}</span>, sortValue: (service) => service.status, searchValue: (service) => statusLabel(service.status) },
    { id: "updatedAt", header: "Updated", cell: (service) => <span className="whitespace-nowrap text-slate-500">{new Date(service.updatedAt).toLocaleDateString()}</span>, sortValue: (service) => service.updatedAt },
    { id: "actions", header: "Action", cell: (service) => <Link href={`/cms/services/${encodeURIComponent(service.id)}/edit`} onClick={(event) => event.stopPropagation()} aria-label={`Edit ${service.title}`} title="Edit service" className="inline-flex size-8 items-center justify-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-primary"><Pencil size={14}/></Link>, className: "w-20 text-right" },
  ], []);

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout
      icon={<BriefcaseBusiness size={18}/>}
      title="Services"
      description="Manage public service pages, packages, and published service details."
      headerAction={<Link href="/cms/services/new" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>New service</Link>}
      leftPanel={<div className="min-h-[520px]">
        {error ? <p role="alert" className="py-8 text-center text-xs text-rose-700">{error}</p> : <DataTable rows={services} columns={columns} getRowId={(service) => service.id} selectedRowId={selected?.id} onRowSelect={(service) => setSelectedId(service.id)} searchPlaceholder="Search services" pageSize={8} loading={loading} title="Services directory" emptyTitle="No services yet" emptyDescription="Public service records will appear here when added." variant="plain"/>}
      </div>}
      rightPanel={<div className="min-h-[520px]">
        {selected ? <div className="space-y-5">
          <div className="border-b border-slate-100 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Service details</p><h2 className="mt-1 font-heading text-lg font-bold text-slate-900">{selected.title}</h2><p className="mt-1 text-xs text-slate-500">{selected.category?.name ?? "Uncategorized service"}</p></div>
          <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p><p className="mt-1 text-sm font-semibold text-slate-800">{statusLabel(selected.status)}</p></div>
          <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Summary</p><p className="mt-1 text-sm leading-6 text-slate-600">{selected.summary || "No summary added."}</p></div>
          <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">URL slug</p><p className="mt-1 break-all text-xs text-slate-600">/services/{selected.slug}</p></div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            {[ ["Products", selected._count.products], ["Projects", selected._count.projects], ["Opportunities", selected._count.opportunities], ["Leads", selected._count.leads] ].map(([label, count]) => <div key={String(label)} className="rounded-md bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 text-sm font-bold text-slate-900">{count}</p></div>)}
          </div>
          {selected.status === "PUBLISHED" && <a href={`/services/${selected.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-primary">View public page <ExternalLink size={13}/></a>}
        </div> : <div className="flex min-h-[520px] flex-col items-center justify-center text-center"><span className="flex size-10 items-center justify-center rounded-md bg-slate-50 text-slate-400"><BriefcaseBusiness size={17}/></span><p className="mt-3 text-sm font-bold text-slate-800">Select a service</p><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Choose a service from the directory to review its details.</p></div>}
      </div>}
      rightPanelLabel="Selected service details"
    />
  </div>;
}
