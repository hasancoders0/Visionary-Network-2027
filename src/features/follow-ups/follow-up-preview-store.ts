export type FollowUpPreviewRecord = {
  id: string;
  title: string;
  dueDate: string;
  channel: "email" | "whatsapp";
  status: "Scheduled" | "Completed" | "Cancelled";
  assignedToEmail: string;
  assignedToName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  relatedType: "Opportunity";
  relatedId: string;
  relatedTitle: string;
  createdAt: string;
};

const STORAGE_KEY = "visionary-follow-ups-preview";

export function loadFollowUpRecords(): FollowUpPreviewRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed as FollowUpPreviewRecord[] : [];
  } catch {
    return [];
  }
}

export function saveFollowUpRecords(records: FollowUpPreviewRecord[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Keep the preview form available when browser storage is unavailable.
  }
}
