"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CheckSquare2, Plus, TrendingUp, WalletCards } from "lucide-react";
import { type DemoRole } from "@/features/authentication/demo-accounts";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import type { WorkspaceModule, WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { projectStatuses } from "@/features/projects/project-options";
import { leadStatuses } from "@/features/leads/lead-options";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ProjectDirectoryPreview } from "@/components/projects/project-directory-preview";
import { TaskDirectoryPreview } from "@/components/tasks/task-directory-preview";
import { TaskAssigneeInitials } from "@/components/tasks/task-assignee-initials";
import { TaskPriorityIndicator } from "@/components/tasks/task-priority-indicator";
import { TaskStatusIndicator } from "@/components/tasks/task-status-indicator";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type ModuleConfig = { title: string; description: string; eyebrow: string; createLabel: string; icon: typeof BriefcaseBusiness; fields: { name: string; label: string; kind?: "text" | "email" | "number" | "date" | "url" | "textarea" | "richtext" | "select"; required?: boolean; options?: string[]; placeholder?: string }[]; statusField: string; statuses: string[] };

const configs: Record<WorkspaceModule, ModuleConfig> = {
  projects: { title: "Projects", description: "Coordinate client work, service scope, budget, assets, and delivery status.", eyebrow: "Delivery workspace", createLabel: "New project", icon: BriefcaseBusiness, statusField: "status", statuses: [...projectStatuses], fields: [] },
  tasks: { title: "Tasks", description: "Track project work, ownership, priorities, and status changes.", eyebrow: "Workspace", createLabel: "New task", icon: CheckSquare2, statusField: "status", statuses: ["Backlog", "Todo", "In Progress", "In Review", "Done", "Not Planned", "Duplicate"], fields: [] },
  todo: { title: "Personal Todo", description: "Keep private reminders and daily actions in a lightweight personal list.", eyebrow: "Personal workspace", createLabel: "Add todo", icon: CheckSquare2, statusField: "status", statuses: ["Open", "Done"], fields: [
    { name: "title", label: "Todo", required: true, placeholder: "What needs to get done?" }, { name: "priority", label: "Priority", kind: "select", options: ["Low", "Normal", "High"], required: true }, { name: "dueDate", label: "Due date", kind: "date" }, { name: "reminder", label: "Reminder date", kind: "date" }, { name: "notes", label: "Notes", kind: "textarea" },
  ] },
  leads: { title: "Leads", description: "Save potential client details, then use opportunities to plan outreach.", eyebrow: "Sales workspace", createLabel: "New lead", icon: TrendingUp, statusField: "status", statuses: [...leadStatuses], fields: [] },
  opportunities: { title: "Opportunities", description: "Choose a lead or client, record outreach, and schedule the next steps.", eyebrow: "Sales pipeline", createLabel: "New opportunity", icon: TrendingUp, statusField: "stage", statuses: ["Discovery", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"], fields: [] },
  invoices: { title: "Invoices", description: "Review invoice records. Invoice creation will be prepared in a later step.", eyebrow: "Billing workspace", createLabel: "New invoice", icon: WalletCards, statusField: "status", statuses: ["Draft", "Unpaid", "Paid", "Overdue"], fields: [] },
};

function canCreate(module: WorkspaceModule, role: DemoRole) {
  if (module === "invoices") return false;
  if (module === "todo") return true;
  if (module === "tasks") return role === "admin" || role === "employee" || role === "client";
  if (module === "leads" || module === "opportunities") return role === "admin" || role === "salesperson";
  return role === "admin";
}

function recordMetadata(module: WorkspaceModule, item: WorkspaceRecord) {
  if (module === "projects") {
    const data = item.data;
    const budget = data.budget ? `${data.budget} ${data.currency}` : "";
    return [
      { label: "Client", value: data.clientName },
      { label: "Service", value: data.serviceType },
      { label: "Budget", value: [data.budgetType, budget].filter(Boolean).join(" · ") },
      { label: "Start date", value: data.startDate },
      { label: "Completion date", value: data.completionDate },
      { label: "Team", value: data.teamMemberNames },
    ].filter((entry) => entry.value);
  }
  if (module === "tasks") {
    const data = item.data;
    return [
      { label: "Task type", value: data.taskScope || (data.project ? "Project-based" : "Individual") },
      { label: "Project", value: data.project },
      { label: data.assigneeType || "Assignee", value: data.assigneeEmail },
      { label: "Priority", value: data.priority },
    ].filter((entry) => entry.value);
  }
  if (module === "leads") {
    const data = item.data;
    return [
      { label: "Company", value: data.company },
      { label: "Email", value: data.email },
      { label: "Phone", value: data.phone },
      { label: "Location", value: data.location },
      { label: "Source", value: data.source },
    ].filter((entry) => entry.value);
  }
  if (module === "opportunities") {
    const data = item.data;
    return [
      { label: data.contactType || "Contact", value: data.leadContactName || data.client },
      { label: "Company", value: data.company },
      { label: "Service", value: data.serviceType },
      { label: "Estimated value", value: data.estimatedValue ? `${data.estimatedValue} ${data.currency ?? ""}`.trim() : "" },
      { label: "Next follow-up", value: data.followUpDate },
      { label: "Owner", value: data.owner },
    ].filter((entry) => entry.value);
  }
  return Object.entries(item.data)
    .filter(([key, value]) => value && key !== configs[module].statusField)
    .slice(0, 5)
    .map(([key, value]) => ({ label: key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`), value }));
}

export function WorkspaceRecordsPage({ module }: { module: WorkspaceModule }) {
  const config = configs[module];
  const Icon = config.icon;
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    const active = getPreviewSession();
    setSession(active);
    let cancelled = false;
    setSessionReady(false);
    setLoadError("");
    void fetch(`/api/workspace-records/${module}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load workspace records.");
        if (!cancelled) {
          const nextRecords = result.records ?? [];
          setRecords(nextRecords);
          if (module === "projects") setSelectedProjectId(nextRecords[0]?.id ?? "");
          if (module === "tasks") setSelectedTaskId(nextRecords[0]?.id ?? "");
        }
      })
      .catch((error: unknown) => { if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load workspace records."); })
      .finally(() => { if (!cancelled) setSessionReady(true); });
    return () => { cancelled = true; };
  }, [module]);
  const formHref = `/${module}/new`;
  const allowCreate = sessionReady && canCreate(module, session.role);
  const selectedProject = module === "projects" ? records.find((item) => item.id === selectedProjectId) ?? records[0] : undefined;
  const selectedTask = module === "tasks" ? records.find((item) => item.id === selectedTaskId) ?? records[0] : undefined;
  function canUpdateStatus(item: WorkspaceRecord) {
    if (session.role === "admin") return true;
    if (module === "todo") return item.ownerEmail === session.email;
    if (module === "tasks" && session.role === "employee") return (item.data.assigneeEmail ?? "").split(/[;,]/).some((email) => email.trim().toLowerCase() === session.email.toLowerCase());
    if (module === "tasks" && session.role === "client") return (item.data.assigneeEmail ?? "").split(/[;,]/).some((email) => email.trim().toLowerCase() === session.email.toLowerCase()) || item.data.clientEmail?.toLowerCase() === session.email.toLowerCase();
    if ((module === "leads" || module === "opportunities") && session.role === "salesperson") return item.data.owner?.toLowerCase() === session.name.toLowerCase() || item.data.owner?.toLowerCase() === session.email;
    return false;
  }
  const columns = useMemo<DataTableColumn<WorkspaceRecord>[]>(() => {
    const details = (item: WorkspaceRecord) => recordMetadata(module, item).map((entry) => entry.label + ": " + entry.value).join(" · ");
    return [
      { id: "title", header: module === "tasks" ? "Title" : module === "todo" ? "Todo" : module === "leads" || module === "opportunities" ? "Contact" : "Name", cell: (item) => <span className="inline-flex items-center gap-2">{module === "projects" && item.data.projectNumber && <span className="font-mono text-xs text-slate-400">#{item.data.projectNumber}</span>}<span className="font-semibold text-slate-900">{item.title}</span></span>, sortValue: (item) => item.title, searchValue: (item) => `${item.data.projectNumber ? `#${item.data.projectNumber} ` : ""}${item.title}`, className: "min-w-48" },
      ...(module === "projects" || module === "tasks" ? [] : [{ id: "details", header: "Details", cell: (item: WorkspaceRecord) => <span className="block min-w-72 max-w-2xl truncate" title={details(item)}>{details(item) || "—"}</span>, sortValue: details, searchValue: details }]),
      {
        id: "status",
        header: "Status",
        cell: (item) => module === "tasks"
          ? <TaskStatusIndicator value={item.status} />
          : module !== "projects" && canUpdateStatus(item)
          ? <select aria-label={"Update status for " + item.title} value={item.status} onChange={(event) => void changeStatus(item, event.target.value)} onClick={(event) => event.stopPropagation()} className="relative z-20 h-8 min-w-28 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-primary outline-none focus:border-primary">{config.statuses.map((status) => <option key={status}>{status}</option>)}</select>
          : <span className="inline-flex whitespace-nowrap rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-primary">{item.status}</span>,
        sortValue: (item) => item.status,
        searchValue: (item) => item.status,
      },
      ...(module === "tasks" ? [
        { id: "assignedTo", header: "Assigned to", cell: (item: WorkspaceRecord) => <TaskAssigneeInitials names={item.data.assigneeName} />, sortValue: (item: WorkspaceRecord) => item.data.assigneeName, searchValue: (item: WorkspaceRecord) => item.data.assigneeName },
        { id: "priority", header: "Priority", cell: (item: WorkspaceRecord) => <TaskPriorityIndicator value={item.data.priority} />, sortValue: (item: WorkspaceRecord) => item.data.priority, searchValue: (item: WorkspaceRecord) => item.data.priority },
      ] : []),
      { id: "createdAt", header: module === "tasks" ? "Created at" : "Created", cell: (item) => <span className="whitespace-nowrap text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>, sortValue: (item) => item.createdAt },
    ];
  }, [module, config.statuses, session]);
  async function changeStatus(item: WorkspaceRecord, status: string) {
    const response = await fetch(`/api/workspace-records/${module}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, status }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) { setLoadError(result.error ?? "Could not update this record."); return; }
    const data = { ...item.data, [config.statusField]: status };
    const updated = { ...item, status, data };
    setRecords((current) => current.map((record) => record.id === item.id ? updated : record));
    setLoadError("");
  }
  const dataTable = <DataTable
      rows={records}
      columns={columns}
      getRowId={(item) => item.id}
      getRowHref={module === "tasks" ? (item) => item.data.projectSlug && item.data.taskSlug ? `/projects/${encodeURIComponent(item.data.projectSlug)}/${encodeURIComponent(item.data.taskSlug)}` : `/tasks/${encodeURIComponent(item.id)}/edit` : undefined}
      selectedRowId={module === "projects" ? selectedProject?.id : module === "tasks" ? selectedTask?.id : undefined}
      onRowSelect={module === "projects" ? (item) => setSelectedProjectId(item.id) : module === "tasks" ? (item) => setSelectedTaskId(item.id) : undefined}
      getSearchText={(item) => item.title + " " + item.status + " " + Object.values(item.data).join(" ")}
      searchPlaceholder={"Search " + config.title.toLowerCase()}
      loading={!sessionReady}
      title={module === "todo" ? "My list" : config.title + " directory"}
      description={records.length + (records.length === 1 ? " record" : " records") + " from the database"}
      emptyTitle={"No " + config.title.toLowerCase() + " yet"}
      emptyDescription={config.description + " The connected table currently has no records."}
      emptyAction={allowCreate && module !== "tasks" ? <Link href={formHref} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-bold text-white">{config.createLabel}</Link> : undefined}
      variant={module === "projects" || module === "tasks" ? "plain" : "card"}
    />;
  const recordsNote = <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">Records are read from the connected database. Access is filtered by the signed-in user’s role.</p>;

  return <div className={`${module === "projects" || module === "tasks" ? "workspace-directory-layout " : ""}space-y-5`}>
    {module === "projects" ? <WorkspacePageLayout icon={<Icon size={18} />} title={config.title} description={config.description} headerAction={allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>} leftPanel={dataTable} rightPanel={<ProjectDirectoryPreview project={selectedProject} />} rightPanelLabel="Selected project details" /> : module === "tasks" ? <WorkspacePageLayout icon={<Icon size={18} />} title={config.title} description={config.description} leftPanel={dataTable} rightPanel={<TaskDirectoryPreview task={selectedTask} />} rightPanelLabel="Selected task details" /> : <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Icon size={20}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">{config.eyebrow}</p><h2 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">{config.title}</h2><p className="mt-1 max-w-2xl text-sm leading-5 text-slate-500">{config.description}</p></div></div>{allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>}</div></section>}
    {loadError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800">{loadError}</p>}
    {module === "projects" || module === "tasks" ? recordsNote : <>{dataTable}{recordsNote}</>}
  </div>;
}

