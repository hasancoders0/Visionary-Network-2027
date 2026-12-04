"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { TaskAssigneeInitials } from "@/components/tasks/task-assignee-initials";
import { TaskPriorityIndicator } from "@/components/tasks/task-priority-indicator";
import { TaskStatusIndicator } from "@/components/tasks/task-status-indicator";
import type { WorkspaceRecord } from "@/features/dashboard/workspace-preview-store";

export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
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
  const columns: DataTableColumn<WorkspaceRecord>[] = [
    { id: "title", header: "Title", cell: (task) => <span className="inline-flex items-center gap-2"><span className="font-mono text-xs text-slate-400">#{task.data.projectTaskNumber || "—"}</span><span className="font-semibold text-slate-900">{task.title}</span></span>, sortValue: (task) => task.data.projectTaskNumber || task.title, searchValue: (task) => `#${task.data.projectTaskNumber} ${task.title}` },
    { id: "status", header: "Status", cell: (task) => <TaskStatusIndicator value={task.status} />, sortValue: (task) => task.status, searchValue: (task) => task.status },
    { id: "assignee", header: "Assigned to", cell: (task) => <TaskAssigneeInitials names={task.data.assigneeName} />, sortValue: (task) => task.data.assigneeName, searchValue: (task) => task.data.assigneeName },
    { id: "priority", header: "Priority", cell: (task) => <TaskPriorityIndicator value={task.data.priority} />, sortValue: (task) => task.data.priority, searchValue: (task) => task.data.priority },
    { id: "createdAt", header: "Created at", cell: (task) => <span className="whitespace-nowrap text-slate-500">{new Date(task.createdAt).toLocaleDateString()}</span>, sortValue: (task) => task.createdAt, searchValue: (task) => task.createdAt },
  ];

  const allTasks: TabItem = {
    id: "all-tasks",
    label: "All Task",
    content: error
      ? <p role="alert" className="py-8 text-center text-sm text-rose-700">{error}</p>
      : <DataTable rows={tasks} columns={columns} getRowId={(task) => task.id} getRowHref={taskHref} getSearchText={(task) => task.data.projectName ?? ""} searchPlaceholder="Search tasks" pageSize={8} loading={loading} emptyTitle="No tasks yet" emptyDescription="Tasks available to you will appear here." variant="plain" />,
  };
  const projectTaskTab: TabItem = {
    id: "project-tasks",
    label: "Project Task",
    content: error
      ? <p role="alert" className="py-8 text-center text-sm text-rose-700">{error}</p>
      : <DataTable rows={projectTasks} columns={columns} getRowId={(task) => task.id} getRowHref={taskHref} searchPlaceholder="Search project tasks" pageSize={8} loading={loading} emptyTitle="No project tasks yet" emptyDescription="Tasks assigned to this project will appear here." toolbarLeadingAction={<Link href={`/tasks/new?projectId=${encodeURIComponent(projectId)}`} aria-label="Create task" title="Create task" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"><Plus size={16} /></Link>} variant="plain" />,
  };
  const githubIssues: TabItem = {
    id: "github-issues",
    label: "Github Issue",
    content: <div className="flex min-h-52 flex-col items-center justify-center px-4 py-8 text-center">
      <h3 className="text-sm font-bold text-slate-900">No GitHub issues yet</h3>
      <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">GitHub issues for this project will appear here.</p>
    </div>,
  };

  return <div className="space-y-4">
    <h2 id="project-workspace-heading" className="text-sm font-bold text-slate-900">Workspace</h2>
    <Tabs label="Project workspace" items={[allTasks, projectTaskTab, githubIssues]} />
  </div>;
}
