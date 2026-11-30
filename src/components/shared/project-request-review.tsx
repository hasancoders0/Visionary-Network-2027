"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, Clock3, Mail, MessageCircle, Search, UserRound } from "lucide-react";
import { loadInquiries, saveInquiries, type InquiryRecord, type InquiryStatus } from "@/features/project-requests/request-preview-store";

const statuses: InquiryStatus[] = ["New", "Reviewing", "Contacted", "Qualified", "Closed"];
const inputClass = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10";

function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "#";
}

export function ProjectRequestReview() {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All requests");

  useEffect(() => setInquiries(loadInquiries()), []);

  const filtered = useMemo(() => inquiries.filter((inquiry) => {
    const text = `${inquiry.name} ${inquiry.email} ${inquiry.company} ${inquiry.itemName} ${inquiry.kind}`.toLowerCase();
    return (!search || text.includes(search.toLowerCase())) && (statusFilter === "All requests" || inquiry.status === statusFilter);
  }), [inquiries, search, statusFilter]);

  function updateStatus(id: string, status: InquiryStatus) {
    const updated = inquiries.map((item) => item.id === id ? { ...item, status } : item);
    setInquiries(updated);
    saveInquiries(updated);
  }

  const newCount = inquiries.filter((item) => item.status === "New").length;
  const activeCount = inquiries.filter((item) => item.status !== "Closed").length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><span className="flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><BriefcaseBusiness size={22}/></span><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">New business</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Project requests</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Review service and product enquiries, update their progress, and contact each prospective client.</p></div>
          <div className="flex gap-3"><div className="min-w-28 rounded-md border border-slate-200 bg-slate-50 px-4 py-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">New</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{newCount}</p></div><div className="min-w-28 rounded-md border border-slate-200 bg-slate-50 px-4 py-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Open</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{activeCount}</p></div></div>
        </div>
      </section>

      <section className="overflow-hidden rounded-md border border-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="relative min-w-0 flex-1 sm:max-w-sm"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} className={`${inputClass} w-full pl-9`} placeholder="Search people or requests" aria-label="Search requests"/></div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={inputClass} aria-label="Filter by status"><option>All requests</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
        </div>

        {filtered.length === 0 ? <div className="px-6 py-16 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-md bg-slate-50 text-slate-400"><UserRound size={21}/></span><h3 className="mt-4 text-sm font-bold text-slate-900">{inquiries.length ? "No matching requests" : "No requests yet"}</h3><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">{inquiries.length ? "Try changing your search or status filter." : "New service and product enquiries will appear here when submitted from this browser preview."}</p></div> : <div className="divide-y divide-slate-100">{filtered.map((item) => <article key={item.id} className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">{item.kind}</span><span className="text-[11px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</span></div>
              <h3 className="mt-2 font-heading text-lg font-bold text-slate-950">{item.itemName}</h3>
              <p className="mt-1 text-sm font-semibold text-slate-800">{item.name}{item.company && <span className="font-normal text-slate-500"> · {item.company}</span>}</p>
              <p className="mt-1 break-all text-xs text-slate-500">{item.email}{item.contactMethod === "whatsapp" && item.whatsappNumber && <span> · WhatsApp {item.whatsappNumber}</span>}</p>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.brief}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-500">{item.timeline && <span className="inline-flex items-center gap-1.5"><Clock3 size={13}/>Start: {item.timeline}</span>}{item.budget && <span>Budget: {item.budget}</span>}<span>Preferred: {item.contactMethod === "email" ? "Email" : "WhatsApp"}</span></div>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <select value={item.status} onChange={(event) => updateStatus(item.id, event.target.value as InquiryStatus)} className={`${inputClass} h-9 text-xs font-semibold`} aria-label={`Status for ${item.name}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>
              <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Following up: ${item.itemName}`)}`} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"><Mail size={14}/>Email</a>
              {item.whatsappNumber && <a href={whatsappHref(item.whatsappNumber)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50"><MessageCircle size={14}/>WhatsApp<ArrowUpRight size={13}/></a>}
            </div>
          </div>
        </article>)}</div>}
        <div className="border-t border-amber-100 bg-amber-50/70 px-5 py-3"><p className="text-[11px] leading-5 text-amber-900">Preview storage is limited to this browser. Connect the database and email/WhatsApp services before using this workflow with real client enquiries.</p></div>
      </section>
    </div>
  );
}
