import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET(request: Request, { params }: { params: Promise<{ serviceId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit services." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage public services." }, { status: 403 });
    const { serviceId } = await params;
    const service = await getPrismaClient().service.findUnique({ where: { id: serviceId }, select: { id: true, title: true, slug: true, summary: true, descriptionHtml: true, thumbnailUrl: true, thumbnailAlt: true, gallery: true, packages: true, faqs: true, requirements: true, tags: true, metaTitle: true, metaDescription: true, primaryKeyword: true } });
    if (!service) return NextResponse.json({ error: "Service was not found." }, { status: 404 });
    return NextResponse.json({ service }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/services] Could not load service:", error);
    return NextResponse.json({ error: "Could not load this service." }, { status: 503 });
  }
}
