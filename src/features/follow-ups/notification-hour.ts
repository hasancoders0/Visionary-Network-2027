export function formatNotificationHour(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

export function notificationHourDate(date: string, hour: number) {
  return new Date(date + "T" + String(hour).padStart(2, "0") + ":00:00+06:00");
}

export function isNotificationHour(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 23;
}

export function nextDayNotification(hour: number, now = new Date()) {
  const tomorrow = new Date(now.getTime() + 86400000 + 21600000).toISOString().slice(0, 10);
  return notificationHourDate(tomorrow, hour);
}
