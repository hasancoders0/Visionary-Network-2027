// Dashboard, authentication and API routes must never be indexed.
export const privatePathRoots = [
  "apps", "clients", "cms", "cron", "dashboard", "database", "database-records",
  "inquiries", "invoices", "leads", "media", "my-activities", "my-follow-ups",
  "my-projects", "my-taskboard", "my-won-projects", "opportunities", "profile",
  "project-requests", "projects", "settings", "shared-invoices", "system-settings",
  "tasks", "team-management", "time-tracker", "todo", "work-diary",
  "login", "reset-account", "register", "api", "db-status",
];
