import { redirect } from "next/navigation";
import { RoleDashboardHome } from "@/components/dashboard/role-dashboard-home";
import { getAuthenticatedUser } from "@/features/authentication/server-session";

export const metadata = { title: "Dashboard" };
export default async function DashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <RoleDashboardHome user={user}/>;
}
