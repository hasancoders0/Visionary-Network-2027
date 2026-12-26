import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { parseServiceBody } from "@/lib/cms/service-schema";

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

async function handlePOST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to create services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });
    const parsed = await parseServiceBody(request);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;
    const service = await getPrismaClient().service.create({ data: { ...data, gallery: data.gallery, packages: data.packages, faqs: data.faqs, requirements: data.requirements, tags: data.tags, categoryId: data.categoryId ?? null, status: data.status, publishedAt: data.status === "PUBLISHED" ? new Date() : null }, select: { id: true, slug: true } });
    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use. Choose another slug." }, { status: 409 });
    console.error("[cms/services] Could not create service:", error);
    return NextResponse.json({ error: "Could not save this service." }, { status: 503 });
  }
}

export const POST = withPublicRevalidation(handlePOST);
