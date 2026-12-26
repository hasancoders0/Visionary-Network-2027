import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { parseProductBody } from "@/lib/cms/product-schema";

export async function GET(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit products." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage products." }, { status: 403 });
    const { productId } = await params;
    const product = await getPrismaClient().product.findUnique({ where: { id: productId }, select: { id: true, title: true, slug: true, summary: true, descriptionHtml: true, categoryId: true, thumbnailUrl: true, thumbnailAlt: true, gallery: true, price: true, currency: true, externalUrl: true, tags: true, metaTitle: true, metaDescription: true, primaryKeyword: true, status: true } });
    if (!product) return NextResponse.json({ error: "Product was not found." }, { status: 404 });
    return NextResponse.json({ product }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/products] Could not load product:", error);
    return NextResponse.json({ error: "Could not load this product." }, { status: 503 });
  }
}

async function handlePUT(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit products." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage products." }, { status: 403 });
    const { productId } = await params;
    const parsed = await parseProductBody(request);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;
    const product = await getPrismaClient().product.update({ where: { id: productId }, data: { title: data.title, slug: data.slug, summary: data.summary, descriptionHtml: data.descriptionHtml, categoryId: data.categoryId, thumbnailUrl: data.thumbnailUrl, thumbnailAlt: data.thumbnailAlt, gallery: data.gallery, price: data.price || null, currency: data.price ? data.currency : null, externalUrl: data.externalUrl || null, tags: data.tags, metaTitle: data.metaTitle || null, metaDescription: data.metaDescription || null, primaryKeyword: data.primaryKeyword || null, status: data.status, publishedAt: data.status === "PUBLISHED" ? new Date() : null }, select: { id: true, slug: true } });
    return NextResponse.json({ product });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use. Choose another slug." }, { status: 409 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Product was not found." }, { status: 404 });
    console.error("[cms/products] Could not update product:", error);
    return NextResponse.json({ error: "Could not save this product." }, { status: 503 });
  }
}

async function handleDELETE(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to delete products." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage products." }, { status: 403 });
    const { productId } = await params;
    await getPrismaClient().product.delete({ where: { id: productId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Product was not found." }, { status: 404 });
    console.error("[cms/products] Could not delete product:", error);
    return NextResponse.json({ error: "Could not delete this product." }, { status: 503 });
  }
}

export const PUT = withPublicRevalidation(handlePUT);
export const DELETE = withPublicRevalidation(handleDELETE);
