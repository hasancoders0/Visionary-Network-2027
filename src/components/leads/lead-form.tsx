"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ProjectPageSkeleton } from "@/components/projects/project-page-skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, Plus, Trash2, TrendingUp } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { leadSources } from "@/features/leads/lead-options";
import { type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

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
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setSession(getPreviewSession());
      if (!leadId) setSessionReady(true);
    });
    if (!leadId) return () => { cancelled = true; };
    const applyRecord = (record: WorkspaceRecord) => {
      setContactName(record.title);
      setCompany(record.data.company ?? "");
      setEmail(record.data.email ?? "");
      setPhone(record.data.phone ?? "");
      setLocation(record.data.location ?? "");
      setSource((record.data.source ?? "") as (typeof leadSources)[number] | "");
      setNotes(record.data.notes ?? "");
    };
    void dashboardFetch("/api/workspace-records/leads", { cache: "no-store" }).then(async (response) => {
      const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load this lead.");
      const record = result.records?.find((item) => item.id === leadId);
      if (!record) throw new Error("This lead could not be found or you do not have access to it.");
      if (!cancelled) applyRecord(record);
    }).catch((loadError: unknown) => {
      if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load this lead.");
    }).finally(() => { if (!cancelled) setSessionReady(true); });
    return () => { cancelled = true; };
  }, [leadId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim() && !phone.trim()) {
      setError("Add an email address or phone number so your team can contact this lead.");
      return;
    }

    if (saving) return;
    setSaving(true);
    try {
      const response = await dashboardFetch("/api/workspace-records/leads", { method: leadId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(leadId ? { action: "edit", id: leadId } : {}), contactName: contactName.trim(), companyName: company.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), location: location.trim(), source, notesHtml: sanitizeRichHtml(notes) }) });
        const result = await response.json() as { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not save this lead.");
        router.push("/leads");
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this lead.");
      setSaving(false);
    }
  }

  async function removeLead() {
    if (!leadId || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await dashboardFetch("/api/workspace-records/leads", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not remove this lead.");
      router.push("/leads");
      router.refresh();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not remove this lead.");
      setSaving(false);
      setConfirmRemove(false);
    }
  }

  if (!sessionReady) return <ProjectPageSkeleton mode="form" subject="lead"/>;
  if (session.role !== "admin" && session.role !== "salesperson") return <section className="mx-auto max-w-3xl rounded-md border border-border bg-white p-6 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Access restricted</p><h2 className="mt-2 font-heading text-xl font-bold text-slate-900">{leadId ? "You can’t edit this lead" : "You can’t add a lead"}</h2><p className="mt-2 text-sm text-slate-500">Your workspace role does not have permission for this action.</p><Link href="/leads" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Back to leads<ArrowLeft size={14}/></Link></section>;
  if (leadId && error && !contactName) return <section className="rounded-md border border-rose-200 bg-white p-6 shadow-sm"><h2 className="font-heading text-lg font-bold text-slate-900">Could not open this lead</h2><p className="mt-2 text-sm text-rose-700">{error}</p><Link href="/leads" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Back to leads<ArrowLeft size={14}/></Link></section>;

  return <><WorkspacePageLayout className="project-detail-layout" icon={<TrendingUp size={18}/>}
    title={leadId ? "Edit lead" : "New lead"}
    description={leadId ? "Update this lead’s contact details and context." : "Save a potential client’s contact details and plan the next steps."}
    rightPanelLabel="Lead summary" leftPanelClassName="min-h-[460px] lg:min-h-[640px]"
    leftPanel={<form id="lead-editor-form" onSubmit={submit} className="space-y-6">
      <section className="border-b border-slate-200 pb-8">
        <div className="flex items-start gap-3"><span className="border-r border-slate-200 pr-3 font-heading text-lg font-bold text-slate-400">01</span><div><h2 className="font-heading text-base font-bold text-slate-900">Contact details</h2><p className="mt-1 text-xs text-slate-500">Add the contact information for this lead.</p></div></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Contact name <span className="text-rose-500">*</span><input required autoFocus value={contactName} onChange={(event) => setContactName(event.target.value)} className={inputClass} placeholder="Full name"/></label>
          <label className={labelClass}>Company<input value={company} onChange={(event) => setCompany(event.target.value)} className={inputClass} placeholder="Company or organization"/></label>
          <label className={labelClass}>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} placeholder="name@example.com"/><span className="mt-1 block text-[11px] font-normal text-slate-400">Add an email or phone number.</span></label>
          <label className={labelClass}>Phone<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} placeholder="+1 555 010 1234"/></label>
          <label className={labelClass}>Location<input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} placeholder="City, region, or country"/></label>
          <label className={labelClass}>Source <span className="text-rose-500">*</span><select required value={source} onChange={(event) => setSource(event.target.value as (typeof leadSources)[number] | "")} className={inputClass}><option value="">Choose a source</option>{leadSources.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
      </section>
      <section>
        <div className="flex items-start gap-3"><span className="border-r border-slate-200 pr-3 font-heading text-lg font-bold text-slate-400">02</span><div><h2 className="font-heading text-base font-bold text-slate-900">Notes</h2><p className="mt-1 text-xs text-slate-500">Keep useful context for the next contact or opportunity.</p></div></div>
        <div className="mt-5"><RichContentEditor value={notes} onChange={setNotes} ariaLabel="Lead notes" placeholder="Add conversation context, needs, or follow-up information."/></div>
      </section>
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</p>}
    </form>}
    rightPanel={<div className="space-y-5">
      <h2 className="font-heading text-base font-bold text-slate-900">Lead summary</h2>
      { [["Contact", contactName], ["Company", company], ["Email", email], ["Phone", phone], ["Source", source]].map(([label, value]) =>
        <div key={label} className="border-b border-slate-200 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</p><p className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value || "Not entered"}</p></div>)}
      <div className="flex flex-col gap-2">
        <button type="submit" form="lead-editor-form" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-60">
          {saving ? <LoaderCircle size={14} className="animate-spin"/> : <Plus size={14}/>}{saving ? "Saving…" : leadId ? "Save changes" : "Save lead"}
        </button>
        <Link href="/leads" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft size={14}/>{leadId ? "Cancel" : "Back to leads"}</Link>
        {leadId && <button type="button" disabled={saving} onClick={() => setConfirmRemove(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-rose-200 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={14}/>Remove lead</button>}
      </div>
    </div>}
  /><ConfirmDialog open={confirmRemove} title="Remove lead?" description="This lead will be permanently removed. Leads with linked opportunities or follow-ups cannot be removed here." confirmLabel="Remove lead" busy={saving} onCancel={() => setConfirmRemove(false)} onConfirm={() => void removeLead()}/></>;
}
