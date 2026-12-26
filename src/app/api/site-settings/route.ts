import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { getSiteSettings } from "@/lib/site/settings";
import { parseHeaderCode } from "@/lib/site/header-code";

const url = z.string().max(2000).refine(v => !v || (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/i.test(v), "Use an HTTPS or local asset URL.");
const social = z.string().max(2000).refine(v => !v || /^https:\/\/[^\s]+$/i.test(v), "Use an HTTPS URL.");
const schema = z.object({
  siteTitle: z.string().trim().min(1).max(120), tagline: z.string().max(300),
  logoUrl: url, faviconUrl: url, openGraphImageUrl: url,
  headerCode: z.string().max(30000).refine(value => { try { parseHeaderCode(value); return true; } catch { return false; } }, "Use valid meta, link or script tags for the website head."),
  defaultSeoTitle: z.string().max(160), defaultSeoDescription: z.string().max(320),
  publicContact: z.object({ email: z.union([z.literal(""), z.email()]), phone: z.string().max(80), address: z.string().max(500), whatsapp: z.string().max(80) }),
  socialLinks: z.object({ facebook: social, linkedin: social, youtube: social, github: social })
});
export async function GET() {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  return NextResponse.json(await getSiteSettings(), { headers: { "Cache-Control": "no-store" } });
}
export async function PUT(request: Request) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  await getPrismaClient().siteSettings.upsert({ where: { id: "default" }, create: { id: "default", ...parsed.data }, update: parsed.data });
  revalidateTag("site-settings", { expire: 0 });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
