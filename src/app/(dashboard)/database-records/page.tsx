import { redirect, notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
export default async function DatabaseRecordsPage() {
  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") notFound();
  redirect("/database");
}
