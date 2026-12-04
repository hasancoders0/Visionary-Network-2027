export type WorkspaceModule = "projects" | "tasks" | "todo" | "leads" | "opportunities" | "invoices";
export type WorkspaceRecord = {
  id: string;
  title: string;
  status: string;
  data: Record<string, string>;
  createdAt: string;
  ownerEmail?: string;
  createdByEmail?: string;
};

const keyFor = (module: WorkspaceModule) => `visionary-workspace-${module}-preview`;

export function loadWorkspaceRecords(module: WorkspaceModule): WorkspaceRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(keyFor(module));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed as WorkspaceRecord[] : [];
  } catch {
    return [];
  }
}

export function saveWorkspaceRecords(module: WorkspaceModule, records: WorkspaceRecord[]) {
  try {
    window.localStorage.setItem(keyFor(module), JSON.stringify(records));
  } catch {
    // Keep the workflow available if this browser cannot persist preview data.
  }
}
