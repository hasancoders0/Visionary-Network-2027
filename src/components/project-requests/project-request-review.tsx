"use client";

import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, Building2, CalendarDays, Clock3, FileText, Mail, MessageCircle } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { loadInquiries, saveInquiries, type InquiryRecord, type InquiryStatus } from "@/features/project-requests/request-preview-store";

const statuses: InquiryStatus[] = ["New", "Reviewing", "Contacted", "Qualified", "Closed"];
const inputClass = "h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10";

function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "#";
}

function InquiryPreview({ inquiry, onStatusChange }: { inquiry?: InquiryRecord; onStatusChange: (id: string, status: InquiryStatus) => void }) {
  if (!inquiry) return <div className="flex min-h-72 items-center justify-center text-center text-sm text-slate-500">Select an inquiry to preview its details.</div>;
  const details = [
    { label: "Contact", value: inquiry.name, icon: FileText },
    { label: "Email", value: inquiry.email, icon: Mail },
    { label: "Company", value: inquiry.company, icon: Building2 },
    { label: "Interested in", value: inquiry.itemName, icon: BriefcaseBusiness },
    { label: "Timeline", value: inquiry.timeline, icon: CalendarDays },
    { label: "Budget", value: inquiry.budget, icon: Clock3 },
  ];
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><FileText size={18}/></span>
      <div className="min-w-0 flex-1"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{inquiry.itemName}</h2><p className="mt-1 text-xs text-slate-500">{inquiry.kind} inquiry</p></div>
    </div>
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Status</p><p className="mt-1 text-xs text-slate-500">Inquiry progress</p></div>
      <select value={inquiry.status} onChange={(event) => onStatusChange(inquiry.id, event.target.value as InquiryStatus)} aria-label={`Status for ${inquiry.name}`} className={`${inputClass} min-w-32 bg-white`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
    </div>
    <div className="grid grid-cols-1 gap-y-4">{details.filter((detail) => Boolean(detail.value)).map(({ label, value, icon: Icon }) => <div key={label} className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400"/>{value}</p></div>)}</div>
    <div className="border-t border-slate-200 pt-5"><h3 className="text-sm font-bold text-slate-900">Project brief</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{inquiry.brief || "No brief was provided."}</p><p className="mt-3 text-[11px] text-slate-400">Received {new Date(inquiry.createdAt).toLocaleString()}</p></div>
    <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-5"><a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Following up: ${inquiry.itemName}`)}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"><Mail size={14}/>Email</a>{inquiry.whatsappNumber && <a href={whatsappHref(inquiry.whatsappNumber)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50"><MessageCircle size={14}/>WhatsApp</a>}</div>
  </div>;
}

export function ProjectRequestReview() {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("All inquiries");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loaded = loadInquiries();
      setInquiries(loaded);
      setSelectedId(loaded[0]?.id ?? "");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => inquiries.filter((inquiry) => statusFilter === "All inquiries" || inquiry.status === statusFilter), [inquiries, statusFilter]);
  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0];
  function updateStatus(id: string, status: InquiryStatus) {
    const updated = inquiries.map((item) => item.id === id ? { ...item, status } : item);
    setInquiries(updated);
    saveInquiries(updated);
  }

  const columns: DataTableColumn<InquiryRecord>[] = [
    { id: "inquiry", header: "Inquiry", cell: (item) => <span className="block min-w-0"><span className="block truncate font-semibold text-slate-900">{item.itemName}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{item.name}{item.company ? ` · ${item.company}` : ""}</span></span>, sortValue: (item) => item.itemName, searchValue: (item) => `${item.itemName} ${item.name} ${item.company} ${item.email} ${item.kind}` },
    { id: "type", header: "Type", cell: (item) => <span className="capitalize">{item.kind}</span>, sortValue: (item) => item.kind },
    { id: "status", header: "Status", cell: (item) => <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${item.status === "Closed" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-primary"}`}>{item.status}</span>, sortValue: (item) => item.status },
    { id: "created", header: "Received", cell: (item) => <span className="whitespace-nowrap text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>, sortValue: (item) => item.createdAt },
  ];

  return <div className="workspace-directory-layout space-y-5">
    <WorkspacePageLayout
      icon={<BriefcaseBusiness size={18}/>}
      title="Inquiries"
      description="Review service and product inquiries, update their progress, and contact each prospective client."
      leftPanel={<DataTable rows={filtered} columns={columns} getRowId={(item) => item.id} selectedRowId={selected?.id} onRowSelect={(item) => setSelectedId(item.id)} searchPlaceholder="Search inquiries" title="Inquiries directory" description={`${filtered.length} ${filtered.length === 1 ? "record" : "records"} in this browser preview`} emptyTitle="No inquiries yet" emptyDescription="New service and product inquiries will appear here when submitted." toolbarLeadingAction={<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter inquiries by status" className={inputClass}><option>All inquiries</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>} variant="plain" />}
      rightPanel={<InquiryPreview inquiry={selected} onStatusChange={updateStatus}/>}
      rightPanelLabel="Selected inquiry details"
      rightPanelClassName="flex flex-col"
    />
    <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Inquiry preview records are saved in this browser. Connect inquiry storage and email/WhatsApp services before using this workflow with real client inquiries.</p>
  </div>;
}
