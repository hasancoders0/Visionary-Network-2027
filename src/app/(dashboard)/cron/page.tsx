import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { CronWorkspace } from "@/components/cron/cron-workspace";

export const metadata = { title: "Cron jobs" };
export default async function CronPage() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") redirect("/dashboard");
  return <CronWorkspace/>;
}
