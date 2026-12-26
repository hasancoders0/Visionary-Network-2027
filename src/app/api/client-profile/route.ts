import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const profile = await getPrismaClient().clientProfile.findUnique({ where: { userId: user.id }, select: { fullName: true, phone: true, location: true, email: true, companyName: true, profilePreferences: true } });
  return NextResponse.json({ profile }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const location = typeof body?.location === "string" ? body.location.trim() : "";
  if (!fullName || fullName.length > 160 || phone.length > 40 || location.length > 250) return NextResponse.json({ error: "Check your profile details." }, { status: 400 });

  const raw = body?.profilePreferences;
  const prefs = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const image = typeof prefs.image === "string" ? prefs.image : "";
  const skills = typeof prefs.skills === "string" ? prefs.skills.trim() : "";
  const whatsappLink = typeof prefs.whatsappLink === "string" ? prefs.whatsappLink.trim() : "";
  const links = Array.isArray(prefs.links) ? prefs.links : [];
  const validUrl = (value: string) => { try { return ["https:", "http:"].includes(new URL(value).protocol); } catch { return false; } };
  if (image.length > 1500000 || (image && !validUrl(image) && !/^data:image\/(png|jpeg|webp);base64,/i.test(image)) || skills.length > 1000 || (whatsappLink && !validUrl(whatsappLink)) || links.length > 4 || links.some(link => typeof link !== "string" || link.length > 500 || (link && !validUrl(link)))) return NextResponse.json({ error: "Check your profile preferences." }, { status: 400 });
  const profilePreferences = { image, skills, links: links as string[], followUpChannel: prefs.followUpChannel === "whatsapp" ? "whatsapp" : "email", whatsappLink };
  const result = await getPrismaClient().clientProfile.updateMany({ where: { userId: user.id }, data: { fullName, phone: phone || null, location: location || null, profilePreferences } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Profile unavailable." }, { status: 404 });
}
