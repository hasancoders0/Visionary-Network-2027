import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { catalogKinds, listCatalogRecords, saveCatalogRecord, validateCatalogInput } from "@/lib/cms/catalog-content";

type Context = { params: Promise<{ kind: string }> };
function validKind(value: string) { return catalogKinds.find((kind) => kind === value); }
async function admin(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return { error: NextResponse.json({ error: "Please sign in to manage content." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { error: NextResponse.json({ error: "Only administrators can manage content." }, { status: 403 }) };
  return { user };
}
export async function GET(request: Request, context: Context) {
  try {
    const auth = await admin(request); if ("error" in auth) return auth.error;
    const kind = validKind((await context.params).kind); if (!kind) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
    return NextResponse.json({ records: await listCatalogRecords(kind) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("[cms/catalog] list failed", error); return NextResponse.json({ error: "Could not load content." }, { status: 503 }); }
}
async function handlePOST(request: Request, context: Context) {
  try {
    const auth = await admin(request); if ("error" in auth) return auth.error;
    const kind = validKind((await context.params).kind); if (!kind) return NextResponse.json({ error: "Unknown content type." }, { status: 404 });
    const parsed = validateCatalogInput(kind, await request.json()); if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the content fields." }, { status: 400 });
    const record = await saveCatalogRecord(kind, parsed.data as Record<string, unknown>);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 }); console.error("[cms/catalog] create failed", error); return NextResponse.json({ error: "Could not save content." }, { status: 503 }); }
}

export const POST = withPublicRevalidation(handlePOST);
