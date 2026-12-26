import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { listMedia, uploadMedia, saveAlt, deleteMedia } from "@/features/media/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
async function authorized(request: Request) {
  return (await getAuthenticatedUser(request))?.role === "ADMIN";
}
const forbidden = () => NextResponse.json({ error: "Admin access required." }, { status: 403, headers });
function failure(error: unknown) {
  const message = error instanceof Error && !/ENOENT|EACCES|Prisma|postgres|SQL/i.test(error.message) ? error.message : "The media operation could not be completed.";
  return NextResponse.json({ error: message }, { status: 400, headers });
}
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  const imagesOnly = new URL(request.url).searchParams.get("images") === "1";
  if (user?.role !== "ADMIN" && !(imagesOnly && user?.canManageSite)) return forbidden();
  try {
    const media = await listMedia();
    return NextResponse.json({ media: imagesOnly ? media.filter(item => item.kind === "image") : media }, { headers });
  }
  catch { return NextResponse.json({ error: "Could not load media." }, { status: 503, headers }); }
}
export async function POST(request: Request) {
  if (!await authorized(request)) return forbidden();
  try {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file." }, { status: 400 });
    const url = await uploadMedia(file);
    return NextResponse.json({ url }, { status: 201, headers });
  } catch (error) { return failure(error); }
}
export async function PATCH(request: Request) {
  if (!await authorized(request)) return forbidden();
  const parsed = z.object({ url: z.string().max(2000), alt: z.string().max(500) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid media details." }, { status: 400 });
  try {
    await saveAlt(parsed.data.url, parsed.data.alt);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) { return failure(error); }
}
export async function DELETE(request: Request) {
  if (!await authorized(request)) return forbidden();
  const parsed = z.object({ url: z.string().max(2000) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
  try {
    await deleteMedia(parsed.data.url);
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) { return failure(error); }
}
