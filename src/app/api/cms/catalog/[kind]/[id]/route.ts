import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { catalogKinds, deleteCatalogRecord, findCatalogRecord, saveCatalogRecord, validateCatalogInput } from "@/lib/cms/catalog-content";

type Context = { params: Promise<{ kind: string; id: string }> };
async function check(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Please sign in to manage content." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can manage content." }, { status: 403 });
  return null;
}
export async function GET(request: Request, context: Context) {
  try { const authError = await check(request); if (authError) return authError; const { kind: rawKind, id } = await context.params; const kind = catalogKinds.find((item) => item === rawKind); if (!kind) return NextResponse.json({ error: "Unknown content type." }, { status: 404 }); const record = await findCatalogRecord(kind, id); return record ? NextResponse.json({ record }) : NextResponse.json({ error: "Content not found." }, { status: 404 }); }
  catch (error) { console.error("[cms/catalog] detail failed", error); return NextResponse.json({ error: "Could not load content." }, { status: 503 }); }
}
async function handlePUT(request: Request, context: Context) {
  try { const authError = await check(request); if (authError) return authError; const { kind: rawKind, id } = await context.params; const kind = catalogKinds.find((item) => item === rawKind); if (!kind) return NextResponse.json({ error: "Unknown content type." }, { status: 404 }); const parsed = validateCatalogInput(kind, await request.json()); if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the content fields." }, { status: 400 }); const record = await saveCatalogRecord(kind, parsed.data as Record<string, unknown>, id); return NextResponse.json({ record }); }
  catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 }); if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Content not found." }, { status: 404 }); console.error("[cms/catalog] update failed", error); return NextResponse.json({ error: "Could not save content." }, { status: 503 }); }
}
async function handleDELETE(request: Request, context: Context) {
  try { const authError = await check(request); if (authError) return authError; const { kind: rawKind, id } = await context.params; const kind = catalogKinds.find((item) => item === rawKind); if (!kind) return NextResponse.json({ error: "Unknown content type." }, { status: 404 }); await deleteCatalogRecord(kind, id); return NextResponse.json({ success: true }); }
  catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2025") return NextResponse.json({ error: "Content not found." }, { status: 404 }); console.error("[cms/catalog] delete failed", error); return NextResponse.json({ error: "Could not delete content." }, { status: 503 }); }
}

export const PUT = withPublicRevalidation(handlePUT);
export const DELETE = withPublicRevalidation(handleDELETE);
