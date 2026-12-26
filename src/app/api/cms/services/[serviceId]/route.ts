import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { parseServiceBody } from "@/lib/cms/service-schema";

export async function GET(request: Request, { params }: { params: Promise<{ serviceId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });
    const { serviceId } = await params;
    const service = await getPrismaClient().service.findUnique({ where: { id: serviceId }, select: { id: true, title: true, slug: true, summary: true, descriptionHtml: true, thumbnailUrl: true, thumbnailAlt: true, gallery: true, packages: true, faqs: true, requirements: true, tags: true, metaTitle: true, metaDescription: true, primaryKeyword: true, categoryId: true, featured: true, status: true } });
    if (!service) return NextResponse.json({ error: "Service was not found." }, { status: 404 });
    return NextResponse.json({ service }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/services] Could not load service:", error);
    return NextResponse.json({ error: "Could not load this service." }, { status: 503 });
  }
}

async function handlePUT(request: Request, { params }: { params: Promise<{ serviceId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });
    const { serviceId } = await params;
    const parsed = await parseServiceBody(request);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;
    const service = await getPrismaClient().service.update({ where: { id: serviceId }, data: { ...data, categoryId: data.categoryId ?? null, publishedAt: data.status === "PUBLISHED" ? new Date() : null }, select: { id: true, slug: true } });
    return NextResponse.json({ service });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use. Choose another slug." }, { status: 409 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Service was not found." }, { status: 404 });
    console.error("[cms/services] Could not update service:", error);
    return NextResponse.json({ error: "Could not save this service." }, { status: 503 });
  }
}

async function handleDELETE(request: Request, { params }: { params: Promise<{ serviceId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to delete services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });

    const { serviceId } = await params;
    await getPrismaClient().service.delete({ where: { id: serviceId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Service was not found." }, { status: 404 });
    console.error("[cms/services] Could not delete service:", error);
    return NextResponse.json({ error: "Could not delete this service." }, { status: 503 });
  }
}

export const PUT = withPublicRevalidation(handlePUT);
export const DELETE = withPublicRevalidation(handleDELETE);
