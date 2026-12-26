import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { parseProductBody } from "@/lib/cms/product-schema";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to view products." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage products." }, { status: 403 });
    const products = await getPrismaClient().product.findMany({ orderBy: [{ updatedAt: "desc" }, { title: "asc" }], select: { id: true, title: true, slug: true, summary: true, price: true, currency: true, externalUrl: true, status: true, updatedAt: true, category: { select: { name: true } } } });
    return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/products] Could not load products:", error);
    return NextResponse.json({ error: "Could not load products." }, { status: 503 });
  }
}

async function handlePOST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to create products." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage products." }, { status: 403 });
    const parsed = await parseProductBody(request);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;
    const product = await getPrismaClient().product.create({ data: { title: data.title, slug: data.slug, summary: data.summary, descriptionHtml: data.descriptionHtml, categoryId: data.categoryId, thumbnailUrl: data.thumbnailUrl, thumbnailAlt: data.thumbnailAlt, gallery: data.gallery, price: data.price || null, currency: data.price ? data.currency : null, externalUrl: data.externalUrl || null, tags: data.tags, metaTitle: data.metaTitle || null, metaDescription: data.metaDescription || null, primaryKeyword: data.primaryKeyword || null, status: data.status, publishedAt: data.status === "PUBLISHED" ? new Date() : null }, select: { id: true, slug: true } });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use. Choose another slug." }, { status: 409 });
    console.error("[cms/products] Could not create product:", error);
    return NextResponse.json({ error: "Could not save this product." }, { status: 503 });
  }
}

export const POST = withPublicRevalidation(handlePOST);
