"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, TrendingUp } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { leadSources, leadStatuses } from "@/features/leads/lead-options";
import { loadWorkspaceRecords, saveWorkspaceRecords, type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";

export function LeadForm({ leadId }: { leadId?: string }) {
  const router = useRouter();
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [contactName, setContactName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [source, setSource] = useState<(typeof leadSources)[number] | "">("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const active = getPreviewSession();
    setSession(active);
    if (!leadId) {
      setSessionReady(true);
      return;
    }
    let cancelled = false;
    const applyRecord = (record: WorkspaceRecord) => {
      setContactName(record.title);
      setCompany(record.data.company ?? "");
      setEmail(record.data.email ?? "");
      setPhone(record.data.phone ?? "");
      setLocation(record.data.location ?? "");
      setSource((record.data.source ?? "") as (typeof leadSources)[number] | "");
      setNotes(record.data.notes ?? "");
    };
    void fetch("/api/workspace-records/leads", { cache: "no-store" }).then(async (response) => {
      const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load this lead.");
      const record = result.records?.find((item) => item.id === leadId);
      if (!record) throw new Error("This lead could not be found or you do not have access to it.");
      if (!cancelled) applyRecord(record);
    }).catch((loadError: unknown) => {
      const localRecord = loadWorkspaceRecords("leads").find((item) => item.id === leadId);
      if (!cancelled && localRecord) applyRecord(localRecord);
      else if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load this lead.");
    }).finally(() => { if (!cancelled) setSessionReady(true); });
    return () => { cancelled = true; };
  }, [leadId]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim() && !phone.trim()) {
      setError("Add an email address or phone number so your team can contact this lead.");
      return;
    }

    const data: Record<string, string> = {
      name: contactName.trim(),
      company: company.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      location: location.trim(),
      source,
      status: leadStatuses[0],
      notes: sanitizeRichHtml(notes),
      owner: session.name,
      ownerEmail: session.email,
    };
    if (leadId) {
      const localRecords = loadWorkspaceRecords("leads");
      const local = localRecords.find((item) => item.id === leadId);
      if (local) {
        saveWorkspaceRecords("leads", localRecords.map((item) => item.id === leadId ? { ...item, title: contactName.trim(), data: { ...item.data, ...data, status: item.status } } : item));
        router.push("/leads");
        return;
      }
      void fetch("/api/workspace-records/leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "edit", id: leadId, contactName: contactName.trim(), companyName: company.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), location: location.trim(), source, notesHtml: sanitizeRichHtml(notes) }) }).then(async (response) => {
        const result = await response.json() as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not save this lead.");
        router.push("/leads");
      }).catch((saveError: unknown) => setError(saveError instanceof Error ? saveError.message : "Could not save this lead."));
      return;
    }
    const record: WorkspaceRecord = {
      id: `lead-${crypto.randomUUID()}`,
      title: contactName.trim(),
      status: leadStatuses[0],
      data,
      createdAt: new Date().toISOString(),
      ownerEmail: session.email,
      createdByEmail: session.email,
    };
    saveWorkspaceRecords("leads", [...loadWorkspaceRecords("leads"), record]);
    router.push("/leads");
  }

  if (!sessionReady) return <div className="rounded-md border border-border bg-white p-6 text-sm text-slate-500">Loading workspace…</div>;
  if (session.role !== "admin" && session.role !== "salesperson") return <section className="mx-auto max-w-3xl rounded-md border border-border bg-white p-6 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Access restricted</p><h2 className="mt-2 font-heading text-xl font-bold text-slate-900">{leadId ? "You can’t edit this lead" : "You can’t add a lead"}</h2><p className="mt-2 text-sm text-slate-500">Your workspace role does not have permission for this action.</p><Link href="/leads" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Back to leads<ArrowLeft size={14}/></Link></section>;
  if (leadId && error && !contactName) return <section className="rounded-md border border-rose-200 bg-white p-6 shadow-sm"><h2 className="font-heading text-lg font-bold text-slate-900">Could not open this lead</h2><p className="mt-2 text-sm text-rose-700">{error}</p><Link href="/leads" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Back to leads<ArrowLeft size={14}/></Link></section>;

  return <div className="mx-auto max-w-4xl space-y-5">
    <div>
      <Link href="/leads" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14}/>Back to leads</Link>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Sales workspace</p>
      <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">{leadId ? "Edit lead" : "Add a lead"}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">{leadId ? "Update this lead’s contact details and context." : "Save a potential client’s contact details so your team can follow up and build an opportunity."}</p>
    </div>

    <form onSubmit={submit} className="space-y-5">
      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><TrendingUp size={16}/></span><h3 className="font-heading text-base font-bold text-slate-900">Contact details</h3></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Contact name <span className="text-rose-500">*</span><input required autoFocus value={contactName} onChange={(event) => setContactName(event.target.value)} className={inputClass} placeholder="Full name"/></label>
          <label className={labelClass}>Company<input value={company} onChange={(event) => setCompany(event.target.value)} className={inputClass} placeholder="Company or organization"/></label>
          <label className={labelClass}>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} placeholder="name@example.com"/><span className="mt-1 block text-[11px] font-normal text-slate-400">Add an email or phone number.</span></label>
          <label className={labelClass}>Phone<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} placeholder="+1 555 010 1234"/></label>
          <label className={labelClass}>Location<input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} placeholder="City, region, or country"/></label>
          <label className={labelClass}>Source <span className="text-rose-500">*</span><select required value={source} onChange={(event) => setSource(event.target.value as (typeof leadSources)[number] | "")} className={inputClass}><option value="">Choose a source</option>{leadSources.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
      </section>

      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7">
        <div><h3 className="font-heading text-base font-bold text-slate-900">Notes</h3><p className="mt-1 text-xs leading-5 text-slate-500">Keep useful context for the next contact or opportunity.</p></div>
        <div className="mt-4"><RichContentEditor value={notes} onChange={setNotes} ariaLabel="Lead notes" placeholder="Add conversation context, needs, or follow-up information."/></div>
      </section>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href="/leads" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"><Plus size={14}/>{leadId ? "Save changes" : "Save lead"}</button></div>
      {!leadId && <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Leads are saved in this browser preview only. Database sharing, contact history, and automated follow-ups will be connected later.</p>}
    </form>
  </div>;
}
