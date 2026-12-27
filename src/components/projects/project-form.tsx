"use client";
import { useSystemPreferences } from "@/components/settings/system-preferences";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";
import { emptyTerms } from "@/components/billing/billing-terms-fields";
import { ProjectBillingFields, billingTypeForBudget } from "@/components/billing/project-billing-fields";
import { billingTermsSchema, type BillingTerms } from "@/features/billing/types";

import { ProjectPageSkeleton } from "@/components/projects/project-page-skeleton";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { BriefcaseBusiness, Check, Code2 } from "lucide-react";
import { RichContentEditor, sanitizeRichHtml } from "@/components/cms/rich-content-editor";
import { CalendarDatePicker } from "@/components/ui/calendar-date-picker";
import { ClientPicker } from "@/components/projects/client-picker";
import { ProjectDetailsPanel } from "@/components/projects/project-details-panel";
import { ProjectAssetsField } from "@/components/projects/project-assets-field";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { publicServices } from "@/data/public-services";
import type { TeamMemberRecord } from "@/features/team/team-preview-store";
import { projectBudgetTypes, projectCurrencies, projectStatuses } from "@/features/projects/project-options";
import type { ProjectAssetLink } from "@/features/projects/project-types";
import type { ClientDirectoryRecord } from "@/features/clients/client-preview-store";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import type { ProjectWorkType } from "@/features/projects/project-work-type";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const dateInputClass = inputClass.replace("mt-2 ", "");
const labelClass = "block text-xs font-semibold text-slate-700";

function localDateToday(timezone = "Asia/Dhaka") {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function SectionTitle({ number, title, description }: { number: string; title: string; description?: string }) {
  return <div className="flex items-start gap-3"><span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">{number}</span><div><h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>{description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}</div></div>;
}

export function ProjectForm({ projectId, defaultCurrency = "USD" }: { projectId?: string; defaultCurrency?: string }) {
  const router = useRouter();
  const { timezone } = useSystemPreferences();
  const [name, setName] = useState("");
  const [workType, setWorkType] = useState<ProjectWorkType>("CLIENT");
  const internal = workType === "INTERNAL";
  const [client, setClient] = useState<ClientDirectoryRecord | null>(null);
  const [serviceType, setServiceType] = useState("");
  const [status, setStatus] = useState<(typeof projectStatuses)[number]>("Planning");
  const [billingTerms, setBillingTerms] = useState<BillingTerms>({ ...emptyTerms, billingType: "FULL", schedule: "ON_COMPLETION" });
  const selectedBilling = billingTerms.billingType ?? "FULL";
  const budgetType: (typeof projectBudgetTypes)[number] = internal ? "No budget" : selectedBilling === "HOURLY" ? "Hourly" : selectedBilling === "MONTHLY" || selectedBilling === "WEEKLY" ? "Retainer" : "Fixed price";
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState<(typeof projectCurrencies)[number]>(projectCurrencies.find(c => c === defaultCurrency) ?? "USD");
  const [startDate, setStartDate] = useState(() => localDateToday(timezone));
  const [completionDate, setCompletionDate] = useState("");
  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [teamMemberIds, setTeamMemberIds] = useState<string[]>([]);
  const [githubUrl, setGithubUrl] = useState("");
  const [assets, setAssets] = useState<ProjectAssetLink[]>([]);
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [teamLoading, setTeamLoading] = useState(true);
  const [projectLoading, setProjectLoading] = useState(Boolean(projectId));
  const [editingProject, setEditingProject] = useState<WorkspaceRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const teamResponse = await dashboardFetch("/api/team-management", { cache: "no-store" });
        const teamResult = await teamResponse.json() as { members?: Omit<TeamMemberRecord, "canManageSite" | "publicProfile" | "profileComplete" | "status">[]; error?: string };
        if (!teamResponse.ok) throw new Error(teamResult.error ?? "Could not load project team members.");
        if (cancelled) return;
        setMembers((teamResult.members ?? []).map((member) => ({ ...member, canManageSite: false, publicProfile: false, profileComplete: true, status: "Active" })));
        if (projectId) {
          const projectsResponse = await dashboardFetch("/api/workspace-records/projects", { cache: "no-store" });
          const projectsResult = await projectsResponse.json() as { records?: WorkspaceRecord[]; error?: string };
          if (!projectsResponse.ok) throw new Error(projectsResult.error ?? "Could not load this project.");
          const record = projectsResult.records?.find((item) => item.id === projectId || item.data.projectSlug === projectId);
          if (!record) throw new Error("This project could not be found.");
          if (cancelled) return;
          const billingResponse = await dashboardFetch("/api/billing?projectId=" + encodeURIComponent(record.id), { cache: "no-store" });
          if (!billingResponse.ok) throw new Error("Could not load project billing information.");
          if (billingResponse.ok) {
            const billing = await billingResponse.json();
            const parsed = billingTermsSchema.safeParse(billing.project?.billingTerms);
            const terms = parsed.success ? parsed.data : emptyTerms;
            const billingType = billingTypeForBudget(record.data.budgetType ?? "", terms);
            setBillingTerms(billingType === "NONE" ? { ...emptyTerms, billingType: "FULL", schedule: "ON_COMPLETION" } : { ...terms, billingType, ...(["HOURLY", "MONTHLY", "WEEKLY"].includes(billingType) ? { rate: terms.rate || record.data.budget || undefined } : {}) });
          }
          setEditingProject(record);
          setWorkType(record.data.budgetType === "No budget" ? "INTERNAL" : "CLIENT");
          setName(record.title);
          const existingService = record.data.serviceType ?? "";
          setServiceType(publicServices.find((service) => service.title.trim().toLowerCase() === existingService.trim().toLowerCase())?.title ?? existingService);
          setStatus((projectStatuses.find((item) => item.toLowerCase() === record.status.toLowerCase()) ?? "Planning") as (typeof projectStatuses)[number]);
          setBudget(record.data.budget ?? "");
          setCurrency((projectCurrencies.find((item) => item === record.data.currency) ?? "USD") as (typeof projectCurrencies)[number]);
          setStartDate(record.data.startDate || localDateToday(timezone));
          setCompletionDate(record.data.completionDate || "");
          setGithubUrl(record.data.githubUrl ?? "");
          setBrief(record.data.description ?? "");
          try {
            const ids = JSON.parse(record.data.teamMemberIds ?? "[]") as unknown;
            setTeamMemberIds(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
          } catch { setTeamMemberIds([]); }
          try {
            const links = JSON.parse(record.data.assets ?? "[]") as unknown;
            setAssets(Array.isArray(links) ? links.filter((asset): asset is ProjectAssetLink => Boolean(asset && typeof asset === "object" && typeof (asset as ProjectAssetLink).label === "string" && typeof (asset as ProjectAssetLink).url === "string")) : []);
          } catch { setAssets([]); }
          if (record.data.budgetType !== "No budget" && record.data.clientName && record.data.clientEmail) setClient({ id: record.data.clientId ?? "", fullName: record.data.clientName, email: record.data.clientEmail, registrationStatus: (record.data.clientRegistrationStatus as ClientDirectoryRecord["registrationStatus"]) || "Not registered" });
        }
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load project details.");
      } finally {
        if (!cancelled) { setTeamLoading(false); setProjectLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [projectId]);

  function toggleTeamMember(memberId: string) {
    setTeamMemberIds((selected) => selected.includes(memberId) ? selected.filter((id) => id !== memberId) : [...selected, memberId]);
  }

  const previewTeam = members.filter((member) => teamMemberIds.includes(member.id));
  const previewProject: WorkspaceRecord = {
    id: "new-project-preview",
    title: name.trim() || "New project",
    status,
    createdAt: "",
    data: {
      projectNumber: "",
      projectSlug: "",
      workType,
      clientId: internal ? "" : client?.id ?? "",
      clientName: internal ? "" : client?.fullName ?? "",
      serviceType,
      status,
      budgetType,
      billingType: internal ? "NONE" : selectedBilling,
      billingTerms: internal ? "" : JSON.stringify(billingTerms),
      budget: budgetType === "No budget" ? "" : budget,
      currency: budgetType === "No budget" ? "" : currency,
      startDate,
      completionDate,
      completedAt: "",
      teamMembers: JSON.stringify(previewTeam.map(({ id, name: memberName, title, role }) => ({ id, name: memberName, title, role }))),
      assets: JSON.stringify(assets.filter((asset) => asset.label.trim() && asset.url.trim())),
      githubUrl,
      description: sanitizeRichHtml(brief),
    },
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!startDate) { setError("Choose a start date for the project."); return; }
    if (!internal && !client) { setError("Search for an existing client or add a new client."); return; }
    const incompleteAsset = assets.some((asset) => Boolean(asset.label.trim()) !== Boolean(asset.url.trim()));
    if (incompleteAsset) { setError("Add both a label and URL for each project asset link."); return; }
    if (!internal && (!Number.isFinite(Number(budget)) || Number(budget) <= 0)) { setError("Enter a budget amount greater than zero."); return; }
    if (!internal && selectedBilling === "MILESTONE" && !billingTerms.milestones?.length) { setError("Add at least one milestone."); return; }
    if (!internal && selectedBilling === "PARTIAL" && Number(billingTerms.reportedReceived || 0) > Number(budget)) { setError("Advance cannot exceed the project budget."); return; }
    if (status === "Completed" && !completionDate) { setError("Add the completion date for a completed project."); return; }
    if (completionDate && completionDate < startDate) { setError("The completion date cannot be earlier than the start date."); return; }

    setSaving(true);
    try {
      const response = await dashboardFetch("/api/projects", {
        method: editingProject ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(editingProject ? { id: editingProject.id } : {}), name: name.trim(), workType, ...(!internal ? { clientName: client?.fullName, clientEmail: client?.email, budget, currency, billingTerms } : {}), serviceType, status, budgetType, startDate, completionDate, teamMemberIds, gitRepoUrl: githubUrl.trim(), assets: assets.filter((asset) => asset.label.trim() && asset.url.trim()).map((asset) => ({ label: asset.label.trim(), url: asset.url.trim() })), briefHtml: sanitizeRichHtml(brief) }),
      });
      const result = await response.json() as { error?: string; project?: { id: string } };
      if (!response.ok) throw new Error(result.error ?? (editingProject ? "Could not update this project." : "Could not create this project."));
      router.push(`/projects/${encodeURIComponent(result.project?.id || editingProject?.id || "")}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : editingProject ? "Could not update this project." : "Could not create this project.");
      setSaving(false);
    }
  }

  if (projectLoading) return <ProjectPageSkeleton mode="form" />;
  if (projectId && !editingProject) return <section className="rounded-md border border-border bg-white p-6"><p role="alert" className="text-sm text-rose-700">{error || "This project is unavailable."}</p></section>;

  return <WorkspacePageLayout
    className="project-detail-layout"
    icon={<BriefcaseBusiness size={18} />}
    title={editingProject ? name.trim() || "Edit project" : name.trim() || "New project"}
    description={!internal && client ? <>{client.fullName}{serviceType ? ` · ${serviceType}` : ""}</> : internal ? "Set up the internal project and delivery team." : "Set up the client, scope, budget, and delivery team."}
    headerAction={<span className="inline-flex w-fit whitespace-nowrap rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary">{status}</span>}
    leftPanelClassName="min-h-[520px] lg:min-h-[720px]"
    rightPanelLabel="Project preview"
    leftPanel={<form onSubmit={submit} className="space-y-6">
      <section className="border-b border-slate-200 pb-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle number="01" title="Project details" description={internal ? "Identify the internal work and service." : "Identify the work and connect it to a client and service."} />
          <label className={labelClass}>Project type
            <select className={inputClass} value={workType} onChange={(event) => setWorkType(event.target.value as ProjectWorkType)}>
              <option value="CLIENT">Client Work</option><option value="INTERNAL">Internal Work</option>
            </select>
          </label>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Project name <span className="text-rose-500">*</span><input required autoFocus value={name} onChange={(event) => setName(event.target.value)} className={inputClass} placeholder="e.g. Ecommerce website redesign" /></label>
          {!internal && <><ClientPicker selected={client} onSelect={setClient}/>
          <label className={labelClass}>Client email<input readOnly required type="email" value={client?.email ?? ""} className={`${inputClass} bg-slate-50 text-slate-600`} placeholder="Select a client to fill in their email" /></label></>}
          <label className={labelClass}>Service type <span className="text-rose-500">*</span><select required value={serviceType} onChange={(event) => setServiceType(event.target.value)} className={inputClass}><option value="">Choose a service</option>{serviceType && !publicServices.some((service) => service.title === serviceType) && <option value={serviceType}>{serviceType}</option>}{publicServices.map((service) => <option key={service.number} value={service.title}>{service.title}</option>)}</select></label>
        </div>
      </section>

      <section className="border-b border-slate-200 pb-8">
        <SectionTitle number="02" title="Status and timeline" description="Set the delivery stage and project dates." />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>Status <select disabled={editingProject?.status === "In Review"} value={status} onChange={(event) => setStatus(event.target.value as (typeof projectStatuses)[number])} className={inputClass}>{(editingProject?.status === "In Review" ? ["Planning"] : projectStatuses).map((option) => <option key={option}>{option}</option>)}</select>{editingProject?.status === "In Review" && <span className="mt-1 block text-xs text-slate-500">Approval moves this request to Planning.</span>}</label>
          <label className={labelClass}>Start date <span className="text-rose-500">*</span><CalendarDatePicker required value={startDate} onChange={setStartDate} className={dateInputClass} ariaLabel="Start date" /></label>
          <label className={labelClass}>Completion date{status === "Completed" && <span className="text-rose-500"> *</span>}<CalendarDatePicker required={status === "Completed"} min={startDate} value={completionDate} onChange={setCompletionDate} className={dateInputClass} ariaLabel="Completion date" /></label>
        </div>
      </section>

      {!internal && <section className="border-b border-slate-200 pb-8">
        <SectionTitle number="03" title="Billing information" description="Choose how this project will be billed."/>
        <div className="mt-5"><ProjectBillingFields value={billingTerms} onChange={setBillingTerms} budget={budget} onBudget={setBudget} currency={currency} onCurrency={setCurrency}/></div>
      </section>}
      <section className="border-b border-slate-200 pb-8">
        <SectionTitle number="04" title="Team and repository" description="Assign active admins, employees, or salespeople and connect the source repository." />
        <div className="mt-5">
          <p className="text-xs font-semibold text-slate-700">Team members</p>
          {teamLoading ? <p className="mt-2 text-xs text-slate-500">Loading active team members…</p> : members.length ? <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{members.map((member) => {
            const selected = teamMemberIds.includes(member.id);
            return <label key={member.id} className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 transition ${selected ? "border-blue-200 bg-blue-50/60" : "border-slate-200 hover:bg-slate-50"}`}><input type="checkbox" checked={selected} onChange={() => toggleTeamMember(member.id)} className="size-4 accent-blue-600"/><span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-white text-[11px] font-bold text-primary ring-1 ring-slate-100">{member.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{member.name}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{member.title} · {member.role}</span></span>{selected && <Check size={15} className="text-primary"/>}</label>;
          })}</div> : <p className="mt-2 rounded-md bg-slate-50 px-3.5 py-3 text-xs text-slate-500">No active admins or team members are available to assign.</p>}
        </div>
        <label className={`${labelClass} mt-5 block`}>Git repository URL <span className="font-normal text-slate-400">(optional)</span><span className="relative block"><Code2 size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/><input type="url" value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} className={`${inputClass} pl-10`} placeholder="https://github.com/organization/repository" /></span></label>
      </section>

      <ProjectAssetsField value={assets} onChange={setAssets}/>

      <section className="border-b border-slate-200 pb-8">
        <SectionTitle number="05" title="Project brief" description="Write the project scope and important context using the shared rich-text editor." />
        <div className="mt-5"><RichContentEditor value={brief} onChange={setBrief} ariaLabel="Project brief" placeholder="Describe the project scope, goals, deliverables, and important context." /></div>
      </section>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href={editingProject ? `/projects/${encodeURIComponent(editingProject.data.projectSlug || editingProject.id)}` : "/projects"} className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button type="submit" disabled={saving || teamLoading} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"><BriefcaseBusiness size={14}/>{saving ? "Saving changes…" : editingProject?.status === "In Review" ? "Approve and move to Planning" : editingProject ? "Save changes" : "Create project"}</button></div>
    </form>}
    rightPanel={<ProjectDetailsPanel project={previewProject} showBrief={false} />}
  />;
}

