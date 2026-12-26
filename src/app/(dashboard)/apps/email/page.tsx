import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { EmailPage } from "@/components/email/email-page";
export const metadata = { title: "Email" };
export default async function EmailPageRoute() {
  const user = await getAuthenticatedUser();
  if (!user || user.role === "CLIENT") redirect("/login");
  return <EmailPage canSend={user.role === "ADMIN"}/>;
}
