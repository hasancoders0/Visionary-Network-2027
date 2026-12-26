"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { TaskAssigneeInitials } from "@/components/tasks/task-assignee-initials";
import { TaskInlineField } from "@/components/tasks/task-inline-field";
import { taskStatusOptions } from "@/components/tasks/task-status-indicator";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";

export type ProjectTaskProgress = { completed: number; total: number };

const statusOrder = ["In Progress", "In Review", "Todo", "Backlog", "Done", "Not Planned", "Duplicate"];
const priorityOrder = ["Urgent", "High", "Normal", "Low"];
const rank = (order: string[], value?: string) => {
  const index = order.indexOf(value ?? "");
  return index < 0 ? order.length : index;
};
const assignees = (task: WorkspaceRecord) => (task.data.assigneeName ?? "").split(/[;,]/).map((name) => name.trim()).filter(Boolean);

export function ProjectWorkspace({ projectId, onProgressChange, canWork: canWorkProp = true }: { projectId: string; onProgressChange: (progress: ProjectTaskProgress) => void; canWork?: boolean }) {
  const [tasks, setTasks] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [savingTaskId, setSavingTaskId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  useEffect(() => {
    let cancelled = false;
    void dashboardFetch("/api/workspace-records/tasks", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load tasks.");
        if (!cancelled) {
          setSession(getPreviewSession());
          const records = result.records ?? [];
          const planned = records.filter((task) => task.data.projectId === projectId && !["Not Planned", "Duplicate"].includes(task.status));
          onProgressChange({ completed: planned.filter((task) => task.status === "Done").length, total: planned.length });
          setTasks(records);
        }
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load tasks."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [projectId, onProgressChange]);

  const projectTasks = useMemo(() => tasks.filter((task) => task.data.projectId === projectId), [projectId, tasks]);
  const assigneeOptions = useMemo(() => [...new Set(projectTasks.flatMap(assignees))].sort((a, b) => a.localeCompare(b)), [projectTasks]);
  const visibleTasks = useMemo(() => projectTasks
    .filter((task) => (!statusFilter || task.status === statusFilter)
      && (!priorityFilter || task.data.priority === priorityFilter)
      && (!assigneeFilter || (assigneeFilter === "Unassigned" ? !assignees(task).length : assignees(task).includes(assigneeFilter))))
    .sort((a, b) => rank(statusOrder, a.status) - rank(statusOrder, b.status)
      || rank(priorityOrder, a.data.priority) - rank(priorityOrder, b.data.priority)
      || a.title.localeCompare(b.title)), [projectTasks, statusFilter, assigneeFilter, priorityFilter]);
  const filterClass = "h-10 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10";
  const filters = <>
    <select aria-label="Filter by status" className={filterClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{taskStatusOptions.map((option) => <option key={option.label}>{option.label}</option>)}</select>
    <select aria-label="Filter by assignee" className={filterClass} value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}><option value="">All assignees</option>{assigneeOptions.map((name) => <option key={name}>{name}</option>)}<option>Unassigned</option></select>
    <select aria-label="Filter by priority" className={filterClass} value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">All priorities</option>{priorityOrder.map((priority) => <option key={priority}>{priority}</option>)}</select>
  </>;
  const taskHref = (task: WorkspaceRecord) => task.data.projectSlug && task.data.taskSlug ? `/projects/${encodeURIComponent(task.data.projectSlug)}/${encodeURIComponent(task.data.taskSlug)}` : `/tasks/${encodeURIComponent(task.id)}/edit`;
  const canEdit = (task: WorkspaceRecord) => session.role === "admin"
    || ((session.role === "employee" || session.role === "salesperson") && (task.data.assigneeEmail ?? "").split(/[;,]/).some((email) => email.trim().toLowerCase() === session.email.toLowerCase()))
    || (session.role === "client" && task.data.createdByEmail?.toLowerCase() === session.email.toLowerCase());
  const canCreate = canWorkProp && ["admin", "employee", "salesperson", "client"].includes(session.role);
  async function updateTaskField(task: WorkspaceRecord, field: "status" | "priority", value: string) {
    if (!canEdit(task) || savingTaskId || (field === "status" ? task.status : task.data.priority) === value) return;
    setSavingTaskId(task.id);
    setSaveError("");
    try {
      const response = await dashboardFetch("/api/workspace-records/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "inline", id: task.id, [field]: value }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save this task.");
      const updated = tasks.map((item) => item.id === task.id
        ? { ...item, ...(field === "status" ? { status: value } : {}), data: { ...item.data, [field]: value } }
        : item);
      setTasks(updated);
      const planned = updated.filter((item) => item.data.projectId === projectId && !["Not Planned", "Duplicate"].includes(item.status));
      onProgressChange({ completed: planned.filter((item) => item.status === "Done").length, total: planned.length });
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : "Could not save this task.");
    } finally {
      setSavingTaskId("");
    }
  }
  const columns: DataTableColumn<WorkspaceRecord>[] = [
    { id: "title", header: "Title", cell: (task) => <span className="inline-flex items-center gap-2"><span className="font-mono text-xs text-slate-400">#{task.data.projectTaskNumber || "—"}</span><span className="font-semibold text-slate-900">{task.title}</span></span>, sortValue: (task) => task.data.projectTaskNumber || task.title, searchValue: (task) => `#${task.data.projectTaskNumber} ${task.title}` },
    { id: "status", header: "Status", cell: (task) => <TaskInlineField field="status" value={task.status} editable={canEdit(task)} saving={Boolean(savingTaskId)} onChange={(value) => void updateTaskField(task, "status", value)} />, sortValue: (task) => task.status, searchValue: (task) => task.status },
    { id: "assignee", header: "Assigned to", cell: (task) => <TaskAssigneeInitials names={task.data.assigneeName} />, sortValue: (task) => task.data.assigneeName, searchValue: (task) => task.data.assigneeName },
    { id: "priority", header: "Priority", cell: (task) => <TaskInlineField field="priority" value={task.data.priority || ""} editable={canEdit(task)} saving={Boolean(savingTaskId)} onChange={(value) => void updateTaskField(task, "priority", value)} />, sortValue: (task) => task.data.priority, searchValue: (task) => task.data.priority },
    { id: "createdAt", header: "Created at", cell: (task) => <span className="whitespace-nowrap text-slate-500">{new Date(task.createdAt).toLocaleDateString()}</span>, sortValue: (task) => task.createdAt, searchValue: (task) => task.createdAt },
    { id: "actions", header: "", cell: (task) => canEdit(task) ? <Link href={taskHref(task)} aria-label={`Edit task: ${task.title}`} title="Edit task" onClick={(event) => event.stopPropagation()} className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={14} /></Link> : <span aria-hidden="true" className="inline-block size-8" />, className: "w-12 text-right" },
  ];

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="project-workspace-heading" className="text-base font-bold text-slate-900">Project tasks</h2>
      {!loading && !error && <span className="text-xs text-slate-500">{projectTasks.length} {projectTasks.length === 1 ? "task" : "tasks"}</span>}
    </div>
    {saveError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{saveError}</p>}
    {error
      ? <p role="alert" className="py-8 text-center text-sm text-rose-700">{error}</p>
      : <DataTable rows={visibleTasks} columns={columns} getRowId={(task) => task.id} searchPlaceholder="Search project tasks" loading={loading} emptyTitle={statusFilter || assigneeFilter || priorityFilter ? "No matching tasks" : "No project tasks yet"} emptyDescription={statusFilter || assigneeFilter || priorityFilter ? "Adjust the filters to see more tasks." : "Tasks assigned to this project will appear here."} compactToolbar toolbarBeforeSearch={filters} toolbarAction={canCreate && <Link href={`/tasks/new?projectId=${encodeURIComponent(projectId)}`} aria-label="Create task" title="Create task" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Plus size={16} /></Link>} variant="plain" />}
  </div>;
}
