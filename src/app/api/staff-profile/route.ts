import { withPublicRevalidation } from "@/lib/cms/public-revalidation";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export const runtime = "nodejs";
export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user || user.role === "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const account = await getPrismaClient().user.findUnique({
    where: { id: user.id },
    select: { email: true, role: true, adminProfile: true, employeeProfile: true, salespersonProfile: true },
  });
  const profile = account?.adminProfile ?? account?.employeeProfile ?? account?.salespersonProfile;
  if (!account || !profile) return NextResponse.json({ error: "Profile unavailable." }, { status: 404 });
  return NextResponse.json({ profile: {
    name: profile.name ?? user.name, personalEmail: profile.personalEmail ?? "", image: profile.image,
    phone: profile.phone ?? "", location: profile.location ?? "", bio: profile.bio ?? "",
    skills: profile.skills, website: profile.website ?? "", linkedin: profile.linkedinUrl ?? "",
    github: profile.githubUrl ?? "", facebook: profile.facebookUrl ?? "", portfolio: profile.portfolioUrl ?? "",
    followUpChannel: profile.followUpChannel === "WHATSAPP" ? "whatsapp" : "email",
    whatsappLink: profile.whatsappLink ?? "", title: profile.title ?? "",
    employmentType: "employmentType" in profile ? profile.employmentType : null,
    role: account.role, email: account.email,
  } }, { headers: { "Cache-Control": "no-store" } });
}

async function handlePATCH(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role === "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const clean = (key: string) => typeof body?.[key] === "string" ? (body[key] as string).trim() : "";
  const name = clean("name"), personalEmail = clean("personalEmail"), image = clean("image");
  const phone = clean("phone"), location = clean("location"), bio = clean("bio");
  const website = clean("website"), linkedin = clean("linkedin"), github = clean("github"), facebook = clean("facebook");
  const whatsappLink = clean("whatsappLink");
  const skills = Array.isArray(body?.skills) ? [...new Set(body.skills.filter((v): v is string => typeof v === "string").map(v => v.trim()).filter(Boolean))] : [];
  const webUrl = (value: string) => { try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; } };
  const imageValid = !image || webUrl(image) || /^\/(?!\/)/.test(image) || /^data:image\/(png|jpeg|webp);base64,/i.test(image);
  if (!name || name.length > 160 || personalEmail.length > 254 || (personalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) ||
    phone.length > 40 || location.length > 250 || bio.length > 500 || image.length > 1500000 || !imageValid ||
    skills.length > 20 || skills.some(v => v.length > 80) || [website, linkedin, github, facebook].some(v => v && (v.length > 500 || !webUrl(v))) ||
    (whatsappLink && (!webUrl(whatsappLink) || !/^https:\/\/(wa\.me|([a-z0-9-]+\.)*whatsapp\.com)(\/|$)/i.test(whatsappLink))))
    return NextResponse.json({ error: "Check your profile details and image size." }, { status: 400 });
  const data = {
    name, personalEmail: personalEmail || null, image: image || null, phone: phone || null, location: location || null,
    bio: bio || null, skills, linkedinUrl: linkedin || null, githubUrl: github || null,
    facebookUrl: facebook || null, portfolioUrl: website || null,
    followUpChannel: body?.followUpChannel === "whatsapp" ? "WHATSAPP" as const : "EMAIL" as const,
    whatsappLink: whatsappLink || null,
  };
  try {
    const db = getPrismaClient();
    const result = user.role === "ADMIN" ? await db.adminProfile.updateMany({ where: { userId: user.id }, data })
      : user.role === "EMPLOYEE" ? await db.employeeProfile.updateMany({ where: { userId: user.id }, data })
      : await db.salespersonProfile.updateMany({ where: { userId: user.id }, data });
    if (!result.count) return NextResponse.json({ error: "Profile unavailable." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not save your profile." }, { status: 503 }); }
}

export const PATCH = withPublicRevalidation(handlePATCH);
