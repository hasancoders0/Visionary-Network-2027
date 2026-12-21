import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to view services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });

    const services = await getPrismaClient().service.findMany({
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
      select: { id: true, title: true, slug: true, summary: true, status: true, updatedAt: true, category: { select: { name: true } }, _count: { select: { products: true, projects: true, opportunities: true, leads: true } } },
    });
    return NextResponse.json({ services }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/services] Could not load services:", error);
    return NextResponse.json({ error: "Could not load services." }, { status: 503 });
  }
}
