import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { DatabaseStudio } from "@/features/database-studio/database-studio";

export const dynamic = "force-dynamic";
export default async function DatabasePage() {
  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") notFound();
  return <DatabaseStudio />;
}
