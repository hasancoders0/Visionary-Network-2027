import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const projects = await getPrismaClient().project.findMany({
    where: { currency: { not: null } },
    select: { id: true, name: true, client: { select: { fullName: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ projects }, { headers: { "Cache-Control": "private, no-store" } });
}
