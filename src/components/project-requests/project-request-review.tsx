"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, Building2, CalendarDays, Clock3, FileText, Mail, MessageCircle } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { RecordStatusSelect } from "@/components/ui/record-status-select";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { type InquiryRecord, type InquiryStatus } from "@/features/project-requests/request-preview-store";

const statuses: InquiryStatus[] = ["New", "Reviewing", "Reviewed", "Contacted", "Qualified", "Closed"];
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
    { label: "Preferred contact", value: inquiry.contactMethod, icon: MessageCircle },
    { label: "WhatsApp number", value: inquiry.whatsappNumber, icon: MessageCircle },
  ];
  return <div className="min-w-0 space-y-6">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><FileText size={18}/></span>
      <div className="min-w-0 flex-1"><h2 className="break-words font-heading text-lg font-bold leading-6 text-slate-950">{inquiry.itemName}</h2><p className="mt-1 text-xs text-slate-500">{inquiry.kind} inquiry</p></div>
    </div>
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Status</p><p className="mt-1 text-xs text-slate-500">Inquiry progress</p></div>
      <RecordStatusSelect value={inquiry.status} options={statuses} label={`Status for ${inquiry.name}`} onChange={(status) => onStatusChange(inquiry.id, status as InquiryStatus)} />
    </div>
    <div className="grid grid-cols-1 gap-y-4">{details.filter((detail) => Boolean(detail.value)).map(({ label, value, icon: Icon }) => <div key={label} className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 flex min-w-0 items-center gap-2 break-words text-sm font-semibold text-slate-800"><Icon size={14} className="shrink-0 text-slate-400"/>{value}</p></div>)}</div>
    {inquiry.packageDetails && <section className="rounded-md border border-blue-100 bg-blue-50/50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Selected package · {inquiry.packageDetails.key}</p>
      <h3 className="mt-1 text-sm font-bold text-slate-900">{inquiry.packageDetails.name}</h3>
      {inquiry.packageDetails.description && <p className="mt-2 text-sm leading-5 text-slate-600">{inquiry.packageDetails.description}</p>}
      <div className="mt-2 space-y-1 text-xs text-slate-600">
        {inquiry.packageDetails.price && <p>Price: ${inquiry.packageDetails.price}</p>}
        {inquiry.packageDetails.deliveryDays && <p>Delivery: {inquiry.packageDetails.deliveryDays} days</p>}
        {inquiry.packageDetails.revisions && <p>Revisions: {inquiry.packageDetails.revisions}</p>}
      </div>
      {inquiry.packageDetails.features && <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">{inquiry.packageDetails.features.split("\n").filter(Boolean).map((feature, index) => <li key={index}>{feature}</li>)}</ul>}
    </section>}
    <div className="border-t border-slate-200 pt-5"><h3 className="text-sm font-bold text-slate-900">Project brief</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{inquiry.brief || "No brief was provided."}</p><p className="mt-3 text-[11px] text-slate-400">Received {new Date(inquiry.createdAt).toLocaleString()}</p></div>
    <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-5"><a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Following up: ${inquiry.itemName}`)}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"><Mail size={14}/>Email</a>{inquiry.whatsappNumber && <a href={whatsappHref(inquiry.whatsappNumber)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50"><MessageCircle size={14}/>WhatsApp</a>}</div>
  </div>;
}

export function ProjectRequestReview() {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("All inquiries");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    dashboardFetch("/api/inquiries", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load inquiries.");
        return result.inquiries as InquiryRecord[];
      })
      .then((loaded) => {
        setInquiries(loaded);
        setSelectedId(loaded[0]?.id ?? "");
        const requestedStatus = new URLSearchParams(window.location.search).get("status");
        if (requestedStatus && statuses.includes(requestedStatus as InquiryStatus)) setStatusFilter(requestedStatus);
      })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message || "Could not load inquiries."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => inquiries.filter((inquiry) => statusFilter === "All inquiries" || inquiry.status === statusFilter), [inquiries, statusFilter]);
  const selected = inquiries.find((item) => item.id === selectedId) ?? filtered[0];
  async function selectInquiry(item: InquiryRecord) {
    setSelectedId(item.id);
    if (item.status !== "New") return;
    setError("");
    try {
      const response = await dashboardFetch(`/api/inquiries/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ review: true }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not mark inquiry as reviewed.");
      setInquiries((items) => items.map((entry) => entry.id === item.id ? { ...entry, status: result.inquiry.status } : entry));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not mark inquiry as reviewed."); }
  }
  async function updateStatus(id: string, status: InquiryStatus) {
    setError("");
    try {
      const response = await dashboardFetch(`/api/inquiries/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update inquiry.");
      setInquiries((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update inquiry."); }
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
      leftPanel={<DataTable rows={filtered} columns={columns} getRowId={(item) => item.id} selectedRowId={selected?.id} onRowSelect={(item) => void selectInquiry(item)} searchPlaceholder="Search inquiries" loading={loading} title="Inquiries directory" description={loading ? undefined : `${filtered.length} ${filtered.length === 1 ? "record" : "records"} in the directory`} emptyTitle="No inquiries yet" emptyDescription="New service and product inquiries will appear here when submitted." toolbarLeadingAction={<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setSelectedId(""); }} aria-label="Filter inquiries by status" className={inputClass}><option>All inquiries</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>} variant="plain" />}
      rightPanel={<InquiryPreview inquiry={selected} onStatusChange={updateStatus}/>}
      rightPanelLabel="Selected inquiry details"
      rightPanelClassName="flex flex-col"
    />
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
  </div>;
}

