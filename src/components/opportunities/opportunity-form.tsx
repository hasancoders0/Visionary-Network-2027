"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, TrendingUp } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { OpportunityContactPicker } from "@/components/opportunities/opportunity-contact-picker";
import { OpportunityFollowUpFields } from "@/components/opportunities/opportunity-follow-up-fields";
import { publicServices } from "@/data/public-services";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadClientDirectory } from "@/features/clients/client-preview-store";
import { loadWorkspaceRecords, saveWorkspaceRecords, type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { loadTeamMembers, type TeamMemberRecord } from "@/features/team/team-preview-store";
import { loadFollowUpRecords, saveFollowUpRecords, type FollowUpPreviewRecord } from "@/features/follow-ups/follow-up-preview-store";
import { buildOpportunityContacts, createEmptyFollowUpSchedule, opportunityStages } from "@/features/opportunities/opportunity-options";
import type { OpportunityContact, OpportunityFollowUpSlot } from "@/features/opportunities/opportunity-types";
import { projectCurrencies } from "@/features/projects/project-options";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "block text-xs font-semibold text-slate-700";

function ContactDetails({ contact }: { contact: OpportunityContact }) {
  return <div className="mt-2 rounded-md border border-slate-100 bg-slate-50 px-3.5 py-3 text-[11px] text-slate-600"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-800">{contact.name}</span>{contact.company && <span>· {contact.company}</span>}<span className={`rounded px-2 py-1 font-semibold ${contact.type === "Lead" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}`}>{contact.type}{contact.registrationStatus ? ` · ${contact.registrationStatus}` : ""}</span></div><div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">{contact.email && <a href={`mailto:${contact.email}`} className="hover:text-primary">{contact.email}</a>}{contact.phone && <a href={`tel:${contact.phone}`} className="hover:text-primary">{contact.phone}</a>}</div></div>;
}

export function OpportunityForm() {
  const router = useRouter();
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [leads, setLeads] = useState<WorkspaceRecord[]>([]);
  const [clients, setClients] = useState<ReturnType<typeof loadClientDirectory>>([]);
  const [opportunityOwners, setOpportunityOwners] = useState<Pick<TeamMemberRecord, "email" | "name" | "title" | "followUpChannel">[]>([]);
  const [contactId, setContactId] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [currency, setCurrency] = useState<(typeof projectCurrencies)[number]>("USD");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [followUps, setFollowUps] = useState<OpportunityFollowUpSlot[]>(createEmptyFollowUpSchedule);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const activeSession = getPreviewSession();
    const activeTeam = loadTeamMembers().filter((member) => member.status === "Active" && !member.removedAt);
    const owners = activeTeam
      .filter((member) => member.role === "Salesperson" || (activeSession.role === "admin" && member.role === "Admin" && member.email.toLowerCase() === activeSession.email))
      .map(({ email, name, title, followUpChannel }) => ({ email, name, title, followUpChannel }));
    if (activeSession.role === "admin" && activeSession.email && !owners.some((owner) => owner.email.toLowerCase() === activeSession.email)) {
      owners.unshift({ email: activeSession.email, name: activeSession.name || "Me", title: "Administrator", followUpChannel: "email" });
    }
    setSession(activeSession);
    setLeads(loadWorkspaceRecords("leads"));
    setClients(loadClientDirectory());
    setOpportunityOwners(owners);
    const self = owners.find((owner) => owner.email.toLowerCase() === activeSession.email);
    setAssignedToEmail(activeSession.role === "salesperson" ? activeSession.email : self?.email ?? owners[0]?.email ?? "");
    setSessionReady(true);
  }, []);

  const contacts = useMemo(() => buildOpportunityContacts(leads, clients), [leads, clients]);
  const selectedContact = contacts.find((contact) => contact.id === contactId);
  const assignedOwner = opportunityOwners.find((member) => member.email.toLowerCase() === assignedToEmail.toLowerCase());

  function updateContact(contact?: OpportunityContact) {
    setContactId(contact?.id ?? "");
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!selectedContact) { setError("Search for and select an existing lead or client."); return; }
    if (!serviceType) { setError("Choose the service this opportunity relates to."); return; }
    if (Number(estimatedValue) <= 0) { setError("Enter an estimated value greater than zero."); return; }
    if (!assignedToEmail) { setError("Select an active salesperson to own this opportunity."); return; }
    if (session.role === "admin" && !assignedOwner) { setError("Select yourself or an active salesperson from the list."); return; }

    const opportunityId = `opportunity-${crypto.randomUUID()}`;
    const opportunityTitle = `${selectedContact.name} · ${serviceType}`;
    const activeFollowUps = followUps.filter((slot) => slot.active && slot.date);
    const ownerName = session.role === "salesperson" ? session.name : assignedOwner?.name ?? "";
    const ownerEmail = session.role === "salesperson" ? session.email : assignedOwner?.email ?? "";
    const stage = opportunityStages[0];
    const data: Record<string, string> = {
      name: opportunityTitle,
      contactId: selectedContact.id,
      contactType: selectedContact.type,
      ...(selectedContact.leadId ? { leadId: selectedContact.leadId } : {}),
      ...(selectedContact.clientId ? { clientId: selectedContact.clientId } : {}),
      leadContactName: selectedContact.name,
      client: selectedContact.name,
      company: selectedContact.company,
      clientEmail: selectedContact.email,
      clientPhone: selectedContact.phone,
      serviceType,
      currency,
      estimatedValue,
      stage,
      owner: ownerName,
      ownerEmail,
      followUps: JSON.stringify(followUps),
      followUpDate: activeFollowUps[0]?.date ?? "",
      notes: sanitizeRichHtml(notes),
    };
    const record: WorkspaceRecord = {
      id: opportunityId,
      title: opportunityTitle,
      status: stage,
      data,
      createdAt: new Date().toISOString(),
      ownerEmail,
      createdByEmail: session.email,
    };

    const channel = assignedOwner?.followUpChannel ?? "email";
    const createdAt = new Date().toISOString();
    const followUpRecords: FollowUpPreviewRecord[] = activeFollowUps.map((slot, index) => ({
      id: `${opportunityId}-follow-up-${index + 1}`,
      title: `${serviceType} follow-up · ${selectedContact.name}`,
      dueDate: slot.date,
      channel,
      status: "Scheduled",
      assignedToEmail: ownerEmail,
      assignedToName: ownerName,
      contactName: selectedContact.name,
      contactEmail: selectedContact.email,
      contactPhone: selectedContact.phone,
      relatedType: "Opportunity",
      relatedId: opportunityId,
      relatedTitle: opportunityTitle,
      createdAt,
    }));

    saveWorkspaceRecords("opportunities", [...loadWorkspaceRecords("opportunities"), record]);
    if (followUpRecords.length) saveFollowUpRecords([...loadFollowUpRecords(), ...followUpRecords]);
    router.push("/opportunities");
  }

  if (!sessionReady) return <div className="rounded-md border border-border bg-white p-6 text-sm text-slate-500">Loading workspace…</div>;
  if (session.role !== "admin" && session.role !== "salesperson") return <section className="mx-auto max-w-3xl rounded-md border border-border bg-white p-6 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Access restricted</p><h2 className="mt-2 font-heading text-xl font-bold text-slate-900">You can’t create an opportunity</h2><p className="mt-2 text-sm text-slate-500">Your workspace role does not have permission for this action.</p><Link href="/opportunities" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white">Back to opportunities<ArrowLeft size={14}/></Link></section>;

  return <div className="mx-auto max-w-4xl space-y-5">
    <div><Link href="/opportunities" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14}/>Back to opportunities</Link><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">Sales pipeline</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">New opportunity</h2><p className="mt-2 text-sm leading-6 text-slate-500">Choose a lead or client, define the potential work, and schedule follow-up reminders.</p></div>

    <form onSubmit={submit} className="space-y-5">
      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><TrendingUp size={16}/></span><h3 className="font-heading text-base font-bold text-slate-900">Opportunity details</h3></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><OpportunityContactPicker contacts={contacts} selected={selectedContact} onSelect={updateContact}/>{selectedContact && <ContactDetails contact={selectedContact}/>}</div>
          <label className={labelClass}>Service type <span className="text-rose-500">*</span><select required value={serviceType} onChange={(event) => setServiceType(event.target.value)} className={inputClass}><option value="">Choose a service</option>{publicServices.map((service) => <option key={service.number}>{service.title}</option>)}</select></label>
          <label className={labelClass}>Currency<select value={currency} onChange={(event) => setCurrency(event.target.value as (typeof projectCurrencies)[number])} className={inputClass}>{projectCurrencies.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className={labelClass}>Estimated value <span className="text-rose-500">*</span><input required type="number" min="0.01" step="0.01" value={estimatedValue} onChange={(event) => setEstimatedValue(event.target.value)} className={inputClass} placeholder="0.00"/></label>
          {session.role === "admin" && <label className={labelClass}>Assigned to <span className="text-rose-500">*</span><select required value={assignedToEmail} onChange={(event) => setAssignedToEmail(event.target.value)} className={inputClass}><option value="">Select an owner</option>{opportunityOwners.map((owner) => <option key={owner.email} value={owner.email}>{owner.name} · {owner.title}{owner.email.toLowerCase() === session.email ? " · Me" : ""}</option>)}</select>{!opportunityOwners.length && <span className="mt-1.5 block text-[11px] font-normal text-amber-700">No active salesperson is available to assign this opportunity.</span>}</label>}
        </div>
      </section>

      <OpportunityFollowUpFields value={followUps} onChange={setFollowUps}/>

      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div><h3 className="font-heading text-base font-bold text-slate-900">Notes</h3><p className="mt-1 text-xs leading-5 text-slate-500">Record outreach context, client needs, and useful next steps.</p></div><div className="mt-4"><RichContentEditor value={notes} onChange={setNotes} ariaLabel="Opportunity notes" placeholder="Add discovery notes, questions, and conversation history."/></div></section>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href="/opportunities" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"><Plus size={14}/>Save opportunity</button></div>
      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Opportunities and scheduled reminders are saved in this browser preview only. No email or WhatsApp message is sent until messaging and scheduling are connected.</p>
    </form>
  </div>;
}
