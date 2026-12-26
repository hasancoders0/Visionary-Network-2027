export const systemDefaults = { timezone: "Asia/Dhaka", dateFormat: "DD/MM/YYYY", defaultCurrency: "USD", senderName: "Visionary Network Workspace" };
export const systemTimezones = ["Asia/Dhaka", "UTC", "Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York", "America/Los_Angeles"];
export const systemDateFormats = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
export const systemCurrencies = ["USD", "BDT", "EUR", "GBP", "AED"];
export type SystemSettingsValues = typeof systemDefaults;
export function formatSystemDate(value: Date, timezone: string, format: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return format.replace("YYYY", part("year")).replace("MM", part("month")).replace("DD", part("day"));
}
