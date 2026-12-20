"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { TaskAssigneeInitials } from "@/components/tasks/task-assignee-initials";
import { TaskPriorityIndicator } from "@/components/tasks/task-priority-indicator";
import { TaskStatusIndicator } from "@/components/tasks/task-status-indicator";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";
import { getPreviewSession, type PreviewSession } from "@/features/authentication/session-preview";

export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState<PreviewSession>({ role: "admin", email: "", name: "" });
  useEffect(() => {
    setSession(getPreviewSession());
    let cancelled = false;
    void fetch("/api/workspace-records/tasks", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { records?: WorkspaceRecord[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load tasks.");
        if (!cancelled) setTasks(result.records ?? []);
      })
      .catch((reason: unknown) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load tasks."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const projectTasks = useMemo(() => tasks.filter((task) => task.data.projectId === projectId), [projectId, tasks]);
  const taskHref = (task: WorkspaceRecord) => task.data.projectSlug && task.data.taskSlug ? `/projects/${encodeURIComponent(task.data.projectSlug)}/${encodeURIComponent(task.data.taskSlug)}` : `/tasks/${encodeURIComponent(task.id)}/edit`;
  const canEdit = (task: WorkspaceRecord) => session.role === "admin"
    || ((session.role === "employee" || session.role === "salesperson") && (task.data.assigneeEmail ?? "").split(/[;,]/).some((email) => email.trim().toLowerCase() === session.email.toLowerCase()))
    || (session.role === "client" && task.data.createdByEmail?.toLowerCase() === session.email.toLowerCase());
  const canCreate = ["admin", "employee", "salesperson", "client"].includes(session.role);
  const columns: DataTableColumn<WorkspaceRecord>[] = [
    { id: "title", header: "Title", cell: (task) => <span className="inline-flex items-center gap-2"><span className="font-mono text-xs text-slate-400">#{task.data.projectTaskNumber || "—"}</span><span className="font-semibold text-slate-900">{task.title}</span></span>, sortValue: (task) => task.data.projectTaskNumber || task.title, searchValue: (task) => `#${task.data.projectTaskNumber} ${task.title}` },
    { id: "status", header: "Status", cell: (task) => <TaskStatusIndicator value={task.status} />, sortValue: (task) => task.status, searchValue: (task) => task.status },
    { id: "assignee", header: "Assigned to", cell: (task) => <TaskAssigneeInitials names={task.data.assigneeName} />, sortValue: (task) => task.data.assigneeName, searchValue: (task) => task.data.assigneeName },
    { id: "priority", header: "Priority", cell: (task) => <TaskPriorityIndicator value={task.data.priority} />, sortValue: (task) => task.data.priority, searchValue: (task) => task.data.priority },
    { id: "createdAt", header: "Created at", cell: (task) => <span className="whitespace-nowrap text-slate-500">{new Date(task.createdAt).toLocaleDateString()}</span>, sortValue: (task) => task.createdAt, searchValue: (task) => task.createdAt },
    { id: "actions", header: "", cell: (task) => canEdit(task) ? <Link href={taskHref(task)} aria-label={`Edit task: ${task.title}`} title="Edit task" onClick={(event) => event.stopPropagation()} className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Pencil size={14} /></Link> : <span aria-hidden="true" className="inline-block size-8" />, className: "w-12 text-right" },
  ];

  return <div className="space-y-4">
    <h2 id="project-workspace-heading" className="text-sm font-bold text-slate-900">Project Task</h2>
    {error
      ? <p role="alert" className="py-8 text-center text-sm text-rose-700">{error}</p>
      : <DataTable rows={projectTasks} columns={columns} getRowId={(task) => task.id} searchPlaceholder="Search project tasks" pageSize={8} loading={loading} emptyTitle="No project tasks yet" emptyDescription="Tasks assigned to this project will appear here." toolbarLeadingAction={canCreate && <Link href={`/tasks/new?projectId=${encodeURIComponent(projectId)}`} aria-label="Create task" title="Create task" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Plus size={16} /></Link>} variant="plain" />}
  </div>;
}
