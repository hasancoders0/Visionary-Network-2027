export type InquiryKind = "service" | "product" | "other";
export type InquiryStatus = "New" | "Reviewing" | "Contacted" | "Qualified" | "Closed";
export type InquiryContactMethod = "email" | "whatsapp";

export type InquiryRecord = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  company: string;
  kind: InquiryKind;
  itemName: string;
  slug: string;
  timeline: string;
  budget: string;
  brief: string;
  contactMethod: InquiryContactMethod;
  whatsappNumber: string;
  status: InquiryStatus;
};

export const INQUIRIES_STORAGE_KEY = "visionary-inquiry-preview";

export function loadInquiries(): InquiryRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(INQUIRIES_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? parsed as InquiryRecord[] : [];
  } catch {
    return [];
  }
}

export function saveInquiries(inquiries: InquiryRecord[]) {
  window.localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(inquiries));
}
