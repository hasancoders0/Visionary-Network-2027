"use client";
import { useSystemPreferences } from "@/components/settings/system-preferences";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, CheckSquare2, Eye, Pencil, Plus, TrendingUp, WalletCards } from "lucide-react";
import { type DemoRole } from "@/features/authentication/demo-accounts";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";
import { loadWorkspaceRecords, saveWorkspaceRecords, type WorkspaceModule, type WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { projectStatuses } from "@/features/projects/project-options";
import { leadStatuses } from "@/features/leads/lead-options";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ProjectDirectoryPreview } from "@/components/projects/project-directory-preview";
import { TaskDirectoryPreview } from "@/components/tasks/task-directory-preview";
import { TodoDirectoryPreview } from "@/components/todo/todo-directory-preview";
import { TaskStatusIndicator } from "@/components/tasks/task-status-indicator";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { WorkspaceRecordPreview } from "@/components/dashboard/workspace-record-preview";

type ModuleConfig = { title: string; description: string; eyebrow: string; createLabel: string; icon: typeof BriefcaseBusiness; fields: { name: string; label: string; kind?: "text" | "email" | "number" | "date" | "url" | "textarea" | "richtext" | "select"; required?: boolean; options?: string[]; placeholder?: string }[]; statusField: string; statuses: string[] };

const configs: Record<WorkspaceModule, ModuleConfig> = {
  projects: { title: "Projects", description: "Coordinate client work, service scope, budget, assets, and delivery status.", eyebrow: "Delivery workspace", createLabel: "New project", icon: BriefcaseBusiness, statusField: "status", statuses: [...projectStatuses], fields: [] },
  tasks: { title: "Tasks", description: "Track project work, ownership, priorities, and status changes.", eyebrow: "Workspace", createLabel: "New task", icon: CheckSquare2, statusField: "status", statuses: ["Backlog", "Todo", "In Progress", "In Review", "Done", "Not Planned", "Duplicate"], fields: [] },
  todo: { title: "My Todo", description: "Keep private reminders and daily actions in a lightweight personal list.", eyebrow: "Personal workspace", createLabel: "Add todo", icon: CheckSquare2, statusField: "status", statuses: ["Open", "Done"], fields: [
    { name: "title", label: "Todo", required: true, placeholder: "What needs to get done?" }, { name: "priority", label: "Priority", kind: "select", options: ["Low", "Normal", "High"], required: true }, { name: "dueDate", label: "Due date", kind: "date" }, { name: "reminder", label: "Reminder date", kind: "date" }, { name: "notes", label: "Notes", kind: "textarea" },
  ] },
  leads: { title: "Leads", description: "Save potential client details, then use opportunities to plan outreach.", eyebrow: "Sales workspace", createLabel: "New lead", icon: TrendingUp, statusField: "status", statuses: [...leadStatuses], fields: [] },
  opportunities: { title: "Opportunities", description: "Choose a lead or client, record outreach, and schedule the next steps.", eyebrow: "Sales pipeline", createLabel: "New opportunity", icon: TrendingUp, statusField: "stage", statuses: ["Discovery", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"], fields: [] },
  invoices: { title: "Invoices", description: "Review invoice records. Invoice creation will be prepared in a later step.", eyebrow: "Billing workspace", createLabel: "New invoice", icon: WalletCards, statusField: "status", statuses: ["Draft", "Unpaid", "Paid", "Overdue"], fields: [] },
};

function canCreate(module: WorkspaceModule, role: DemoRole) {
  if (module === "invoices") return false;
  if (module === "todo") return true;
  if (module === "tasks") return role === "admin" || role === "employee" || role === "salesperson" || role === "client";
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

export function WorkspaceRecordsPage({ module, projectScope, personalTasks = false }: { module: WorkspaceModule; projectScope?: "won"; personalTasks?: boolean }) {
  const { formatDate } = useSystemPreferences();
  const config = configs[module];
  const Icon = config.icon;
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState("");
  const [taskProjectFilter, setTaskProjectFilter] = useState("");
  const [selectedTodoId, setSelectedTodoId] = useState("");
  const [selectedRecordId, setSelectedRecordId] = useState("");
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  const [sessionReady, setSessionReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const active = getPreviewSession();
      setSession(active);
      setSessionReady(false);
      setLoadError("");
      return dashboardFetch(`/api/workspace-records/${module}${personalTasks ? "?personal=1" : projectScope ? "?scope=" + projectScope : ""}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { records?: WorkspaceRecord[]; viewerEmail?: string; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load workspace records.");
        if (!cancelled) {
          const databaseRecords = result.records ?? [];
          const localTodos = module === "todo" && result.viewerEmail ? loadWorkspaceRecords("todo").filter((item) => item.ownerEmail?.toLowerCase() === result.viewerEmail?.toLowerCase()) : [];
          const localIds = new Set(localTodos.map((item) => item.id));
          const nextRecords = module === "todo" ? [...localTodos, ...databaseRecords.filter((item) => !localIds.has(item.id))] : databaseRecords;
          setRecords(nextRecords);
          if (module === "projects") setSelectedProjectId(nextRecords[0]?.id ?? "");
          if (module === "tasks") setSelectedTaskId(nextRecords[0]?.id ?? "");
          if (module === "todo") setSelectedTodoId(nextRecords[0]?.id ?? "");
          if (module === "leads" || module === "opportunities" || module === "invoices") setSelectedRecordId(nextRecords[0]?.id ?? "");
        }
      })
      .catch((error: unknown) => { if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load workspace records."); })
      .finally(() => { if (!cancelled) setSessionReady(true); });
    });
    return () => { cancelled = true; };
  }, [module, projectScope, personalTasks]);
  const formHref = `/${module}/new`;
  const allowCreate = sessionReady && canCreate(module, session.role);
  const selectedProject = module === "projects" ? records.find((item) => item.id === selectedProjectId) ?? records[0] : undefined;
  const filteredTasks = useMemo(() => records.filter((item) =>
    (!taskStatusFilter || item.status === taskStatusFilter) &&
    (!taskPriorityFilter || item.data.priority === taskPriorityFilter) &&
    (!taskProjectFilter || (item.data.projectSlug || item.data.project || "__individual") === taskProjectFilter)
  ), [records, taskStatusFilter, taskPriorityFilter, taskProjectFilter]);
  const taskProjects = useMemo(() => {
    const options = new Map<string, string>();
    for (const item of records) {
      options.set(item.data.projectSlug || item.data.project || "__individual", item.data.project || "Individual");
    }
    return [...options.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [records]);
  const selectedTask = module === "tasks" ? filteredTasks.find((item) => item.id === selectedTaskId) ?? filteredTasks[0] : undefined;
  const selectedTodo = module === "todo" ? records.find((item) => item.id === selectedTodoId) ?? records[0] : undefined;
  const selectedRecord = module === "leads" || module === "opportunities" || module === "invoices" ? records.find((item) => item.id === selectedRecordId) ?? records[0] : undefined;
  function canUpdateStatus(item: WorkspaceRecord) {
    // The personal todo endpoint returns only the signed-in user's records.
    if (module === "todo") return true;
    if (session.role === "admin") return true;
    if (module === "tasks" && (session.role === "employee" || session.role === "salesperson")) return (item.data.assigneeEmail ?? "").split(/[;,]/).some((email) => email.trim().toLowerCase() === session.email.toLowerCase());
    if (module === "tasks" && session.role === "client") return item.data.createdByEmail?.toLowerCase() === session.email.toLowerCase();
    if ((module === "leads" || module === "opportunities") && session.role === "salesperson") return item.ownerEmail?.toLowerCase() === session.email.toLowerCase() || item.data.owner?.toLowerCase() === session.name.toLowerCase() || item.data.owner?.toLowerCase() === session.email.toLowerCase();
    return false;
  }
  const columns: DataTableColumn<WorkspaceRecord>[] = (() => {
    const details = (item: WorkspaceRecord) => recordMetadata(module, item).map((entry) => entry.label + ": " + entry.value).join(" · ");
    return [
      { id: "title", header: module === "tasks" ? "Title" : module === "todo" ? "Todo" : module === "leads" || module === "opportunities" ? "Contact" : "Name", cell: (item) => <span className="inline-flex items-center gap-2">{module === "projects" && item.data.projectNumber && <span className="font-mono text-xs text-slate-400">#{item.data.projectNumber}</span>}<span className="font-semibold text-slate-900">{item.title}</span></span>, sortValue: (item) => item.title, searchValue: (item) => `${item.data.projectNumber ? `#${item.data.projectNumber} ` : ""}${item.title}`, className: "min-w-48" },
      ...(module === "projects" || module === "tasks" || module === "todo" || module === "leads" || module === "opportunities" || module === "invoices" ? [] : [{ id: "details", header: "Details", cell: (item: WorkspaceRecord) => <span className="block min-w-72 max-w-2xl truncate" title={details(item)}>{details(item) || "—"}</span>, sortValue: details, searchValue: details }]),
      {
        id: "status",
        header: "Status",
        cell: (item) => module === "tasks"
          ? <TaskStatusIndicator value={item.status} />
          : module === "todo"
          ? <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${item.status.toLowerCase() === "done" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-primary"}`}>{item.status}</span>
          : module !== "projects" && module !== "leads" && module !== "opportunities" && module !== "invoices" && canUpdateStatus(item)
          ? <select aria-label={"Update status for " + item.title} value={item.status} onChange={(event) => void changeStatus(item, event.target.value)} onClick={(event) => event.stopPropagation()} className="relative z-20 h-8 min-w-28 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-primary outline-none focus:border-primary">{config.statuses.map((status) => <option key={status}>{status}</option>)}</select>
          : <span className={`inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-semibold ${item.status.toLowerCase().includes("closed") || item.status.toLowerCase() === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-primary"}`}>{item.status}</span>,
        sortValue: (item) => item.status,
        searchValue: (item) => item.status,
      },
      ...(module !== "tasks" ? [{ id: "createdAt", header: "Created", cell: (item: WorkspaceRecord) => <span className="whitespace-nowrap text-slate-500">{formatDate(new Date(item.createdAt))}</span>, sortValue: (item: WorkspaceRecord) => item.createdAt }] : []),
      ...(module === "projects" && projectScope !== "won" ? [{ id: "view", header: "View", cell: (item: WorkspaceRecord) => <Link href={`/projects/${encodeURIComponent(item.data.projectSlug || item.id)}`} aria-label={`View project: ${item.title}`} title="View project" onClick={(event) => event.stopPropagation()} className="relative z-20 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Eye size={15} /></Link>, className: "w-16 text-right" }] : []),
      ...(module === "leads" ? [{ id: "edit", header: "Actions", cell: (item: WorkspaceRecord) => canUpdateStatus(item) ? <Link href={`/leads/${encodeURIComponent(item.id)}/edit`} aria-label={`Edit lead: ${item.title}`} title="Edit lead" onClick={(event) => event.stopPropagation()} className="relative z-20 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={14} /></Link> : <span aria-hidden="true" className="inline-block size-8" />, className: "w-24 text-right" }] : []),
      ...(module === "opportunities" ? [{ id: "view", header: "View", cell: (item: WorkspaceRecord) => <Link href={`/opportunities/${encodeURIComponent(item.id)}`} aria-label={`View opportunity: ${item.title}`} title="View opportunity" onClick={(event) => event.stopPropagation()} className="relative z-20 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Eye size={15} /></Link>, className: "w-16 text-right" }] : []),
      ...(module === "todo" ? [{ id: "edit", header: "Actions", cell: (item: WorkspaceRecord) => <Link href={`/todo/${encodeURIComponent(item.id)}/edit`} aria-label={`Edit todo: ${item.title}`} title="Edit todo" onClick={(event) => event.stopPropagation()} className="relative z-20 inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={14} /></Link>, className: "w-24 text-right" }] : []),
    ];
  })();
  async function changeStatus(item: WorkspaceRecord, status: string, note?: string) {
    if (module === "todo" && item.id.startsWith("todo-")) {
      const updated = { ...item, status, data: { ...item.data, [config.statusField]: status } };
      const localTodos = loadWorkspaceRecords("todo").map((record) => record.id === item.id ? updated : record);
      saveWorkspaceRecords("todo", localTodos);
      setRecords((current) => current.map((record) => record.id === item.id ? updated : record));
      return;
    }
    const response = await dashboardFetch(`/api/workspace-records/${module}${projectScope ? "?scope=" + projectScope : ""}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, status, note }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) { if (module === "opportunities") throw new Error(result.error ?? "Could not update this record."); setLoadError(result.error ?? "Could not update this record."); return; }
    const data = { ...item.data, [config.statusField]: status };
    const updated = { ...item, status, data };
    setRecords((current) => current.map((record) => record.id === item.id ? updated : record));
    setLoadError("");
  }
  const isWorkspaceRecordPage = module === "leads" || module === "opportunities" || module === "invoices";
  const dataTable = <DataTable
      rows={module === "tasks" ? filteredTasks : records}
      columns={columns}
      getRowId={(item) => item.id}
      selectedRowId={module === "projects" ? selectedProject?.id : module === "tasks" ? selectedTask?.id : module === "todo" ? selectedTodo?.id : isWorkspaceRecordPage ? selectedRecord?.id : undefined}
      onRowSelect={module === "projects" ? (item) => setSelectedProjectId(item.id) : module === "tasks" ? (item) => setSelectedTaskId(item.id) : module === "todo" ? (item) => setSelectedTodoId(item.id) : isWorkspaceRecordPage ? (item) => setSelectedRecordId(item.id) : undefined}
      getSearchText={(item) => item.title + " " + item.status + " " + Object.values(item.data).join(" ")}
      searchPlaceholder={"Search " + config.title.toLowerCase()}
      compactToolbar={module === "tasks"}
      toolbarLeadingAction={module === "tasks" ? <div className="flex shrink-0 items-center gap-2">
        {[
          { label: "Status", all: "All statuses", value: taskStatusFilter, set: setTaskStatusFilter, options: config.statuses.map((status) => [status, status]) },
          { label: "Priority", all: "All priorities", value: taskPriorityFilter, set: setTaskPriorityFilter, options: ["Low", "Normal", "High", "Urgent"].map((priority) => [priority, priority]) },
          { label: "Project", all: "All projects", value: taskProjectFilter, set: setTaskProjectFilter, options: taskProjects },
        ].map((filter) => <select key={filter.label} aria-label={`Filter tasks by ${filter.label.toLowerCase()}`} value={filter.value} onChange={(event) => filter.set(event.target.value)} className="h-10 max-w-44 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-primary">
          <option value="">{filter.all}</option>
          {filter.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>)}
        {(taskStatusFilter || taskPriorityFilter || taskProjectFilter) && <button type="button" onClick={() => { setTaskStatusFilter(""); setTaskPriorityFilter(""); setTaskProjectFilter(""); }} className="px-2 text-xs font-semibold text-primary">Clear filters</button>}
      </div> : undefined}
      loading={!sessionReady}
      title={personalTasks ? "My tasks" : module === "todo" ? "My list" : projectScope === "won" ? "Won projects directory" : config.title + " directory"}
      description={sessionReady ? records.length + (records.length === 1 ? " record" : " records") + (module === "todo" ? " in your personal list" : " from the database") : undefined}
      emptyTitle={projectScope === "won" ? "No won projects yet" : "No " + config.title.toLowerCase() + " yet"}
      emptyDescription={config.description + (module === "todo" ? " Your personal list is empty." : " The connected table currently has no records.")}
      emptyAction={allowCreate && module !== "tasks" ? <Link href={formHref} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-bold text-white">{config.createLabel}</Link> : undefined}
      variant={module === "projects" || module === "tasks" || module === "todo" || module === "leads" || module === "opportunities" || module === "invoices" ? "plain" : "card"}
    />;
  const recordsNote = <p className="rounded-md border border-slate-200 bg-white px-4 py-3 text-[11px] leading-5 text-slate-500">{module === "todo" ? "Todo items are private to your account. Browser preview items remain saved on this device." : "Records are read from the connected database. Access is filtered by the signed-in user’s role."}</p>;

  return <div className={`${module === "projects" || module === "tasks" || module === "todo" || isWorkspaceRecordPage ? "workspace-directory-layout " : ""}space-y-5`}>
    {module === "projects" ? <WorkspacePageLayout icon={<Icon size={18} />} title={projectScope === "won" ? "My Won Projects" : (session.role === "salesperson" || session.role === "employee") ? "My Projects" : config.title} description={projectScope === "won" ? "Projects created from your won opportunities." : config.description} headerAction={allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>} leftPanel={dataTable} rightPanel={<ProjectDirectoryPreview project={selectedProject} showViewActions={projectScope !== "won"} />} rightPanelLabel="Selected project details" /> : module === "tasks" ? <WorkspacePageLayout icon={<Icon size={18} />} title={personalTasks ? "My Taskboard" : (session.role === "salesperson" || session.role === "employee") ? "My Tasks" : config.title} description={config.description} leftPanel={dataTable} rightPanel={<TaskDirectoryPreview task={selectedTask} />} rightPanelLabel="Selected task details" rightPanelClassName="flex flex-col" /> : module === "todo" ? <WorkspacePageLayout icon={<Icon size={18} />} title={config.title} description={config.description} headerAction={allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>} leftPanel={dataTable} rightPanel={<TodoDirectoryPreview todo={selectedTodo} canChangeStatus={Boolean(selectedTodo && canUpdateStatus(selectedTodo))} onStatusChange={(status) => selectedTodo ? changeStatus(selectedTodo, status) : undefined} />} rightPanelLabel="Selected todo details" rightPanelClassName="flex flex-col" /> : isWorkspaceRecordPage ? <WorkspacePageLayout icon={<Icon size={18} />} title={module === "opportunities" && session.role === "salesperson" ? "My Opportunities" : config.title} description={config.description} headerAction={allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>} leftPanel={dataTable} rightPanel={<WorkspaceRecordPreview record={selectedRecord} kind={module === "leads" ? "Lead" : module === "opportunities" ? "Opportunity" : "Invoice"} details={selectedRecord ? [...recordMetadata(module, selectedRecord), { label: "Created", value: new Date(selectedRecord.createdAt).toLocaleString() }] : []} canChangeStatus={Boolean(selectedRecord && canUpdateStatus(selectedRecord))} statusOptions={config.statuses} onStatusChange={(status, note) => selectedRecord ? changeStatus(selectedRecord, status, note) : undefined} />} rightPanelLabel={`Selected ${config.title.toLowerCase()} details`} /> : <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Icon size={20}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">{config.eyebrow}</p><h2 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">{config.title}</h2><p className="mt-1 max-w-2xl text-sm leading-5 text-slate-500">{config.description}</p></div></div>{allowCreate && <Link href={formHref} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-hover"><Plus size={15}/>{config.createLabel}</Link>}</div></section>}
    {loadError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800">{loadError}</p>}
    {module === "projects" || module === "tasks" || module === "todo" || isWorkspaceRecordPage ? recordsNote : <>{dataTable}{recordsNote}</>}
  </div>;
}

