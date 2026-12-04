export type DemoRole = "admin" | "employee" | "salesperson" | "client";

export type DemoAccount = {
  role: DemoRole;
  label: string;
  name: string;
  jobTitle: string;
  email: string;
  password: string;
  description: string;
};

export const DEMO_SESSION_KEY = "visionary-demo-session";

export const demoAccounts: DemoAccount[] = [
  {
    role: "admin",
    label: "Administrator",
    name: "Alex Morgan",
    jobTitle: "Founder & CEO",
    email: "admin@visionary.test",
    password: "1234",
    description: "Manage workspace, clients, and team activity",
  },
  {
    role: "employee",
    label: "Employee",
    name: "Sam Taylor",
    jobTitle: "Developer",
    email: "employee@visionary.test",
    password: "1234",
    description: "Review assigned projects, tasks, and work hours",
  },
  {
    role: "salesperson",
    label: "Salesperson",
    name: "Casey Jordan",
    jobTitle: "Business Development",
    email: "sales@visionary.test",
    password: "1234",
    description: "Manage leads, opportunities, and follow-ups",
  },
  {
    role: "client",
    label: "Client",
    name: "Jordan Lee",
    jobTitle: "Client",
    email: "client@visionary.test",
    password: "1234",
    description: "Follow project progress, invoices, and shared updates",
  },
];
