"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Check, Eye, Pencil, TrendingUp } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { OpportunityFollowUpFields } from "@/components/opportunities/opportunity-follow-up-fields";
import { defaultFollowUpDates } from "@/features/follow-ups/follow-up-types";
import { OpportunityDetailStatus } from "@/components/opportunities/opportunity-detail-status";
import { SelectField } from "@/components/ui/select-field";
import { HourPicker } from "@/components/ui/hour-picker";
import { ProjectPageSkeleton } from "@/components/projects/project-page-skeleton";

type EditorData = {
  viewerRole: string; viewerId: string;
  leads: { id: string; contactName: string; companyName: string | null; email: string | null; phone: string | null }[];
  clients: { id: string; fullName: string; companyName: string | null; email: string | null; phone: string | null }[];
  services: { id: string; title: string }[];
  owners: { id: string; name: string; hour: number }[];
  opportunity: null | { id: string; projectId: string | null; leadId: string | null; clientId: string | null; serviceId: string | null; serviceTypeSnapshot: string | null; ownerId: string; currency: string; estimatedValue: string; stage: string; notes: string; followUps: { id: string; date: string; status: string; hour: number }[] };
};
const field = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-slate-50";
const label = "block text-xs font-semibold text-slate-700";
const primary = "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-60";
const secondary = "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50";

function sectionTitle(number: string, title: string, description: string) {
  return <div className="flex items-start gap-3"><span className="border-r border-slate-200 pr-3 font-heading text-lg font-bold text-slate-400">{number}</span><div><h2 className="font-heading text-base font-bold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p></div></div>;
}

export function OpportunityForm({ id, mode = "new" }: { id?: string; mode?: "new" | "edit" | "view" }) {
  const router = useRouter();
  const [data, setData] = useState<EditorData | null>(null);
  const [contact, setContact] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [value, setValue] = useState("");
  const [notes, setNotes] = useState("");
  const [followUps, setFollowUps] = useState(defaultFollowUpDates);
  const [notificationHour, setNotificationHour] = useState<number | null>(null);
  const [initialHour, setInitialHour] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [revisionRequested, setRevisionRequested] = useState(false);
  const readOnly = mode === "view";

  useEffect(() => {
    if (!readOnly || !id || data?.opportunity?.stage !== "CLOSED_WON") return;
    const controller = new AbortController();
    void dashboardFetch("/api/project-review?opportunityId=" + encodeURIComponent(id), { signal: controller.signal, cache: "no-store" })
      .then(async response => response.ok ? await response.json() as { revision: unknown } : null)
      .then(result => { if (!controller.signal.aborted) setRevisionRequested(Boolean(result?.revision)); })
      .catch(() => {});
    return () => controller.abort();
  }, [readOnly, id, data?.opportunity?.stage]);

  useEffect(() => {
    const controller = new AbortController();
    void dashboardFetch("/api/opportunity-editor" + (id ? "?id=" + encodeURIComponent(id) + (mode === "view" ? "&view=1" : "") : ""), { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as EditorData & { error?: string };
        if (!response.ok) throw new Error(result.error || "Could not load opportunity.");
        if (controller.signal.aborted) return;
        const item = result.opportunity;
        setContact(item?.leadId ? "lead:" + item.leadId : item?.clientId ? "client:" + item.clientId : "");
        setServiceId(item?.serviceId ?? "");
        setOwnerId(item?.ownerId ?? result.viewerId);
        setCurrency(item?.currency ?? "USD");
        setValue(item?.estimatedValue ?? "");
        setNotes(item?.notes ?? "");
        if (item) {
          const scheduled = item.followUps.filter((slot) => slot.status === "SCHEDULED");
          const slots = scheduled.map((slot) => ({ id: slot.id, active: true, date: slot.date }));
          const available = defaultFollowUpDates().filter((slot) => !slots.some((existing) => existing.date === slot.date));
          setFollowUps([...slots, ...available.slice(0, Math.max(0, 5 - slots.length)).map((slot) => ({ ...slot, active: false }))]);
          setInitialHour(scheduled[0]?.hour ?? null);
        }
        setData(result);
      }).catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load opportunity.");
      });
    return () => controller.abort();
  }, [id, mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;
    if (!contact || !serviceId || !ownerId || Number(value) <= 0) { setError("Select a contact, service and owner, and enter a positive value."); return; }
    setSaving(true);
    setError("");
    try {
      const [contactType, contactId] = contact.split(":");
      const response = await dashboardFetch("/api/opportunity-editor", { method: mode === "edit" ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, contactType, contactId, serviceId, ownerId, currency, estimatedValue: value, notes: sanitizeRichHtml(notes), notificationHour: mode === "edit" ? notificationHour : notificationHour ?? data?.owners.find(owner => owner.id === ownerId)?.hour ?? 9, followUps: mode === "edit" ? followUps : followUps.filter((slot) => slot.active && slot.date).map((slot) => slot.date) }) });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok || !result.id) throw new Error(result.error || "Could not save opportunity.");
      router.push("/opportunities/" + result.id);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save opportunity.");
      setSaving(false);
    }
  }

  const contactOptions = data ? [
    ...data.leads.map((item) => ({ id: "lead:" + item.id, name: item.contactName, company: item.companyName, email: item.email, type: "Lead" })),
    ...data.clients.map((item) => ({ id: "client:" + item.id, name: item.fullName, company: item.companyName, email: item.email, type: "Client" })),
  ] : [];
  const selectedContact = contactOptions.find((item) => item.id === contact);
  const selectedService = data?.services.find((item) => item.id === serviceId)?.title ?? data?.opportunity?.serviceTypeSnapshot ?? "";
  const ownerName = data?.owners.find((item) => item.id === ownerId)?.name ?? "";
  const stage = data?.opportunity?.stage.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()) ?? "Discovery";
  const title = mode === "new" ? "New opportunity" : mode === "edit" ? "Edit opportunity" : "Opportunity details";
  const back = mode === "edit" && id ? "/opportunities/" + id : "/opportunities";

  if (!data && !error) return <ProjectPageSkeleton mode="form" subject="opportunity"/>;
  if (!data) return <section className="rounded-md border border-border bg-white p-6"><p role="alert" className="text-sm text-slate-600">{error}</p><Link href="/opportunities" className={secondary}>Back to opportunities</Link></section>;

  return <WorkspacePageLayout className="project-detail-layout" icon={<TrendingUp size={18}/>} title={title}
    description={selectedContact ? selectedContact.name + (selectedService ? " · " + selectedService : "") : "Define the potential work and plan your next steps."}
    headerAction={<span className="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{stage}</span>}
    rightPanelLabel="Opportunity summary" leftPanelClassName="min-h-[460px] lg:min-h-[640px]"
    leftPanel={<form id="opportunity-editor-form" onSubmit={submit} className="space-y-6">
      <section className="border-b border-slate-200 pb-8">
        {sectionTitle("01", "Opportunity details", "Connect the contact, service and estimated value.")}
        {readOnly ? <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[["Contact", selectedContact?.name || "Unavailable"], ["Service", selectedService || "Unavailable"], ["Estimated value", currency + " " + value], ["Assigned", ownerName || "Unavailable"]].map(([key, text]) =>
            <div key={key}><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{key}</p><p className="mt-1.5 text-sm font-semibold text-slate-800">{text}</p></div>)}
        </div> : <fieldset className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={label + (data.viewerRole === "ADMIN" ? " sm:col-span-2" : "")}>Client or lead <span className="text-rose-500">*</span>
            <SelectField required value={contact} onChange={(e) => setContact(e.target.value)} className={field}><option value="">Select a contact</option>{contactOptions.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.type}{item.company ? " · " + item.company : ""}</option>)}</SelectField>
          </label>
          <label className={label}>Service <span className="text-rose-500">*</span><SelectField required value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={field}><option value="">{selectedService || "Select a service"}</option>{data.services.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</SelectField></label>
          <label className={label}>Currency<SelectField value={currency} onChange={(e) => setCurrency(e.target.value)} className={field}>{["USD", "BDT", "EUR", "GBP", "AED"].map((item) => <option key={item}>{item}</option>)}</SelectField></label>
          <label className={label}>Estimated value <span className="text-rose-500">*</span><input required type="number" min="0.01" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className={field} placeholder="0.00"/></label>
          {data.viewerRole === "ADMIN" && <label className={label}>Assigned <span className="text-rose-500">*</span><SelectField required value={ownerId} onChange={(e) => { setOwnerId(e.target.value); setNotificationHour(null); }} className={field}><option value="">Select a person</option>{data.owners.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectField></label>}
        </fieldset>}
      </section>
      <section className="border-b border-slate-200 pb-8">
        {sectionTitle("02", "Notes", "Record discovery notes and useful next steps.")}
        <div className="mt-5">{readOnly ? <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(notes) || "No notes added." }}/> : <RichContentEditor value={notes} onChange={setNotes} ariaLabel="Opportunity notes" placeholder="Add discovery notes and conversation history."/>}</div>
      </section>
      <section>
        <div className="flex flex-wrap items-start justify-between gap-4">
          {sectionTitle("03", "Follow-ups", "Scheduled reminders for this opportunity.")}
          {!readOnly && <div className="flex items-center gap-2"><span className={label}>Reminder hour</span><HourPicker value={notificationHour ?? (mode === "edit" ? initialHour : null) ?? data.owners.find(owner => owner.id === ownerId)?.hour ?? 9} onChange={setNotificationHour}/></div>}
        </div>
        {!readOnly ? <div className="mt-5"><OpportunityFollowUpFields value={followUps} onChange={setFollowUps}/>{mode === "edit" && <p className="mt-2 text-xs text-slate-500">Unchecking a scheduled follow-up cancels it. Changing the reminder hour applies to all scheduled follow-ups.</p>}</div> :
          <div className="mt-4 space-y-2 text-sm text-slate-600">{data.opportunity?.followUps.length ? data.opportunity.followUps.map((slot, index) => <p key={index}>{slot.date} · {slot.status}</p>) : <p>No follow-ups scheduled.</p>}<Link href="/apps/follow-ups" className="text-xs font-semibold text-primary">Manage follow-ups</Link></div>}
      </section>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </form>}
    rightPanel={<OpportunityDetailStatus enabled={readOnly} id={id!} status={stage === "Proposal sent" ? "Proposal Sent" : stage === "Closed won" ? "Closed Won" : stage === "Closed lost" ? "Closed Lost" : stage}><div className="space-y-5">
      <h2 className="font-heading text-base font-bold text-slate-900">Opportunity summary</h2>
      {[["Status", stage], ["Contact", selectedContact?.name || "Not selected"], ["Service", selectedService || "Not selected"], ["Estimated value", value ? currency + " " + value : "Not entered"], ["Assigned", ownerName || "Not selected"]].map(([key, text]) =>
        <div key={key} className="border-b border-slate-200 pb-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{key}</p><p className="mt-1.5 text-sm font-semibold text-slate-800">{text}</p></div>)}
      <div className="flex flex-col gap-2">
        {readOnly && data.opportunity?.stage === "CLOSED_WON" && (revisionRequested ? <Link href={"/opportunities/" + id + "/project-request"} className={primary}>Revise project request</Link> : (!data.opportunity.projectId || data.viewerRole === "ADMIN") && <Link href={data.opportunity.projectId ? "/projects/" + data.opportunity.projectId : "/opportunities/" + id + "/project-request"} className={primary}>{data.opportunity.projectId ? "View project" : "Submit project request"}</Link>)} {readOnly ? (data.opportunity?.stage !== "CLOSED_WON" && <Link href={"/opportunities/" + id + "/edit"} className={primary}><Pencil size={14}/>Edit opportunity</Link>) :
          <button type="submit" form="opportunity-editor-form" disabled={saving} className={primary}><Check size={14}/>{saving ? "Saving…" : mode === "edit" ? "Save changes" : "Create opportunity"}</button>}
        {mode === "edit" && <Link href={"/opportunities/" + id} className={secondary}><Eye size={14}/>View opportunity</Link>}
        {!readOnly && <Link href={back} className={secondary}><ArrowLeft size={14}/>{mode === "edit" ? "Cancel" : "Back to opportunities"}</Link>}
      </div>
    </div></OpportunityDetailStatus>}  />;
}
