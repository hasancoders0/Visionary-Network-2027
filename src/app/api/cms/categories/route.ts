import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

const contentTypes = { Blogs: "BLOG", Services: "SERVICE", Products: "PRODUCT", Tools: "TOOL", "Case studies": "CASE_STUDY", "Service areas": "SERVICE_AREA" } as const;
type CategoryLabel = keyof typeof contentTypes;

function readType(value: unknown): CategoryLabel | null {
  return typeof value === "string" && value in contentTypes ? value as CategoryLabel : null;
}

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to view categories." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage categories." }, { status: 403 });

    const type = readType(new URL(request.url).searchParams.get("type"));
    if (!type) return NextResponse.json({ error: "Choose a valid category type." }, { status: 400 });
    const records = await getPrismaClient().category.findMany({ where: { contentType: contentTypes[type] }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true, _count: { select: { blogs: true, services: true, products: true, tools: true, caseStudies: true, serviceAreas: true } } } });
    const categories = records.map(({ _count, ...category }) => ({ ...category, usageCount: _count.blogs + _count.services + _count.products + _count.tools + _count.caseStudies + _count.serviceAreas }));
    return NextResponse.json({ categories }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cms/categories] Could not load categories:", error);
    return NextResponse.json({ error: "Could not load categories." }, { status: 503 });
  }
}

async function handlePATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to edit categories." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage categories." }, { status: 403 });

    const body = await request.json() as { id?: unknown; name?: unknown; type?: unknown };
    const type = readType(body.type);
    const id = typeof body.id === "string" ? body.id : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const slug = slugify(name);
    if (!id || !type || !name || name.length > 120 || !slug) return NextResponse.json({ error: "Enter a valid category name." }, { status: 400 });

    const category = await getPrismaClient().category.update({ where: { id }, data: { name, slug }, select: { id: true, name: true, slug: true } });
    return NextResponse.json({ category });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "A category with this name already exists for this type." }, { status: 409 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Category was not found." }, { status: 404 });
    console.error("[cms/categories] Could not update category:", error);
    return NextResponse.json({ error: "Could not update the category." }, { status: 503 });
  }
}

async function handleDELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to delete categories." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage categories." }, { status: 403 });

    const body = await request.json() as { id?: unknown };
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Choose a category to delete." }, { status: 400 });
    await getPrismaClient().category.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Category was not found." }, { status: 404 });
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") return NextResponse.json({ error: "This category is in use and cannot be deleted yet." }, { status: 409 });
    console.error("[cms/categories] Could not delete category:", error);
    return NextResponse.json({ error: "Could not delete the category." }, { status: 503 });
  }
}

async function handlePOST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Please sign in to add a category." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage categories." }, { status: 403 });

    const body = await request.json() as { name?: unknown; type?: unknown };
    const type = readType(body.type);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const slug = slugify(name);
    if (!type || !name || name.length > 120 || !slug) return NextResponse.json({ error: "Enter a valid category name." }, { status: 400 });

    const category = await getPrismaClient().category.create({ data: { name, slug, contentType: contentTypes[type] }, select: { id: true, name: true, slug: true } });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "A category with this name already exists for this type." }, { status: 409 });
    console.error("[cms/categories] Could not create category:", error);
    return NextResponse.json({ error: "Could not save the category." }, { status: 503 });
  }
}

export const PATCH = withPublicRevalidation(handlePATCH);
export const DELETE = withPublicRevalidation(handleDELETE);
export const POST = withPublicRevalidation(handlePOST);
