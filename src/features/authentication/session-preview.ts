import { DEMO_SESSION_KEY, type DemoRole } from "@/features/authentication/demo-accounts";

export type PreviewSession = { role: DemoRole; email: string; name: string };

export function getPreviewSession(): PreviewSession {
  try {
    const value = JSON.parse(sessionStorage.getItem(DEMO_SESSION_KEY) ?? "null");
    return value
      ? { role: value.role, email: String(value.email ?? "").toLowerCase(), name: value.name ?? "" }
      : { role: "admin", email: "", name: "" };
  } catch {
    return { role: "admin", email: "", name: "" };
  }
}
