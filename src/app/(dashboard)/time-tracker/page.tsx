import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { PersonalAttendance, TimeAttendance } from "@/components/dashboard/my-activities";
import { redirect } from "next/navigation";

export const metadata = { title: "Time & attendance" };
export default async function TimeTrackerPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (user.role === "CLIENT") redirect("/dashboard");
  return user.role === "ADMIN" ? <TimeAttendance/> : <PersonalAttendance/>;
}
