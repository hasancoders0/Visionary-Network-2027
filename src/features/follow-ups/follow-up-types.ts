export type FollowUpRecord = {
  id: string;
  title: string;
  dueAt: string;
  channel: string;
  status: string;
  ownerName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  projectId?: string | null;
  opportunity: null | { id: string; service: string; stage: string; value: string; currency: string };
};

export function defaultFollowUpDates() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => today.find((item) => item.type === type)?.value ?? "";
  const base = new Date(part("year") + "-" + part("month") + "-" + part("day") + "T12:00:00Z");
  return [3, 7, 14, 21, 30].map((days) => {
    const date = new Date(base);
    date.setUTCDate(date.getUTCDate() + days);
    return { active: true, date: date.toISOString().slice(0, 10) };
  });
}
