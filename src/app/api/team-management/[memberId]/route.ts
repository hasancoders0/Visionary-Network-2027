import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

type RouteContext = { params: Promise<{ memberId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view team profiles." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "This team preview is not available." }, { status: 404 });

    const { memberId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId)) {
      return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    }

    const member = await getPrismaClient().user.findUnique({
      where: { id: memberId },
      select: {
        id: true, email: true, username: true, role: true, status: true,
        adminProfile: true,
        employeeProfile: true,
        salespersonProfile: true,
      },
    });
    if (!member || member.role === "CLIENT") return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    const profile = member.adminProfile ?? member.employeeProfile ?? member.salespersonProfile;
    return NextResponse.json({ member: { id: member.id, name: profile?.name ?? "", email: member.email ?? "", username: member.username, businessEmail: profile?.businessEmail ?? "", title: profile?.title ?? "", role: member.role, status: member.status, employmentType: member.employeeProfile?.employmentType ?? member.salespersonProfile?.employmentType ?? null, image: profile?.image ?? null, phone: profile?.phone ?? null, location: profile?.location ?? null, bio: profile?.bio ?? null, website: profile?.website ?? null, linkedinUrl: profile?.linkedinUrl ?? null, facebookUrl: profile?.facebookUrl ?? null, githubUrl: profile?.githubUrl ?? null, portfolioUrl: profile?.portfolioUrl ?? null, skills: profile?.skills ?? [], publicIntroduction: profile?.publicIntroduction ?? null, publicVisible: profile?.publicVisible ?? false, canManageSite: member.adminProfile?.canManageSite ?? member.employeeProfile?.canManageSite ?? false } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management/preview] Could not load team profile:", error);
    return NextResponse.json({ error: "Could not load this team profile from the database." }, { status: 503 });
  }
}

const employmentTypes = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Contract: "CONTRACT", Internship: "INTERNSHIP" } as const;
const statusValues = { Active: "ACTIVE", "On leave": "ON_LEAVE", Terminated: "TERMINATED" } as const;
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const isMemberId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export async function PUT(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser(request);
    if (!actor) return NextResponse.json({ error: "Please sign in to update team members." }, { status: 401 });
    if (actor.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can update team members." }, { status: 403 });
    const { memberId } = await context.params;
    if (!isMemberId(memberId)) return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    const body = await request.json() as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const businessEmail = typeof body.businessEmail === "string" ? body.businessEmail.trim().toLowerCase() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const role = body.role === "Admin" ? "ADMIN" : body.role === "Employee" ? "EMPLOYEE" : body.role === "Salesperson" ? "SALESPERSON" : null;
    const employmentType = typeof body.employmentType === "string" && body.employmentType in employmentTypes ? employmentTypes[body.employmentType as keyof typeof employmentTypes] : null;
    const status = typeof body.status === "string" && body.status in statusValues ? statusValues[body.status as keyof typeof statusValues] : null;
    const skills = Array.isArray(body.skills) && body.skills.every((item) => typeof item === "string") ? [...new Set(body.skills.map((item) => (item as string).trim()).filter(Boolean))].slice(0, 20) : [];
    if (!name || name.length > 160 || !emailPattern.test(businessEmail) || businessEmail.length > 254 || (username && username.length < 3) || username.length > 64 || !title || title.length > 160 || !role || !employmentType || !status) {
      return NextResponse.json({ error: "Complete the required member details with valid values." }, { status: 400 });
    }
    const prisma = getPrismaClient();
    const existing = await prisma.user.findUnique({ where: { id: memberId }, select: { id: true, role: true, status: true } });
    if (!existing || existing.role === "CLIENT" || (existing.role === "ADMIN") !== (role === "ADMIN")) return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    const profileData = {
      name,
      title,
      businessEmail,
      ...(role === "ADMIN" ? {} : { employmentType }),
      image: typeof body.image === "string" && body.image ? body.image : null,
      phone: typeof body.phone === "string" ? body.phone.trim() || null : null,
      location: typeof body.location === "string" ? body.location.trim() || null : null,
      bio: typeof body.bio === "string" ? body.bio.trim() || null : null,
      website: typeof body.website === "string" ? body.website.trim() || null : null,
      linkedinUrl: typeof body.linkedin === "string" ? body.linkedin.trim() || null : null,
      facebookUrl: typeof body.facebook === "string" ? body.facebook.trim() || null : null,
      githubUrl: typeof body.github === "string" ? body.github.trim() || null : null,
      portfolioUrl: typeof body.website === "string" ? body.website.trim() || null : null,
      skills,
      ...(role === "ADMIN" ? { canManageSite: true } : role === "EMPLOYEE" ? { canManageSite: body.canManageSite === true } : {}),
    };
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: memberId }, data: { email: businessEmail, username: username || null, role, status: existing.status === "INVITED" ? "INVITED" : status } });
      if (role === "ADMIN") {
        const { employmentType: _employmentType, ...adminData } = profileData;
        await tx.adminProfile.upsert({ where: { userId: memberId }, create: { userId: memberId, ...adminData }, update: adminData });
      } else if (role === "EMPLOYEE") {
        await tx.employeeProfile.upsert({ where: { userId: memberId }, create: { userId: memberId, ...profileData }, update: profileData });
        await tx.salespersonProfile.deleteMany({ where: { userId: memberId } });
      } else {
        const { canManageSite: _canManageSite, ...salespersonData } = profileData;
        await tx.salespersonProfile.upsert({ where: { userId: memberId }, create: { userId: memberId, ...salespersonData }, update: salespersonData });
        await tx.employeeProfile.deleteMany({ where: { userId: memberId } });
      }
    });
    return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management] Could not update member:", error);
    const message = error instanceof Error && error.message.includes("Unique constraint") ? "That business email or username is already in use." : "Could not save this team member to the database.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await getAuthenticatedUser(request);
    if (!actor) return NextResponse.json({ error: "Please sign in to update team members." }, { status: 401 });
    if (actor.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can update team members." }, { status: 403 });
    const { memberId } = await context.params;
    if (!isMemberId(memberId)) return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    const body = await request.json() as { action?: string; publicVisible?: unknown };
    if (body.action === "visibility") {
      if (typeof body.publicVisible !== "boolean") return NextResponse.json({ error: "Choose a valid visibility setting." }, { status: 400 });
      const prisma = getPrismaClient();
      const member = await prisma.user.findUnique({ where: { id: memberId }, select: { role: true, status: true, adminProfile: { select: { name: true, title: true } }, employeeProfile: { select: { name: true, title: true } }, salespersonProfile: { select: { name: true, title: true } } } });
      if (!member || member.role === "CLIENT") return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
      const profile = member.adminProfile ?? member.employeeProfile ?? member.salespersonProfile;
      if (body.publicVisible && (member.status !== "ACTIVE" || !profile?.name?.trim() || !profile.title?.trim())) return NextResponse.json({ error: "An active, completed profile is required." }, { status: 400 });
      const data = { publicVisible: body.publicVisible };
      if (member.role === "ADMIN") await prisma.adminProfile.update({ where: { userId: memberId }, data });
      else if (member.role === "EMPLOYEE") await prisma.employeeProfile.update({ where: { userId: memberId }, data });
      else await prisma.salespersonProfile.update({ where: { userId: memberId }, data });
      return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action !== "remove" && body.action !== "restore") return NextResponse.json({ error: "Choose a valid team member action." }, { status: 400 });
    const member = await getPrismaClient().user.findUnique({ where: { id: memberId }, select: { role: true, invitationStatus: true } });
    if (!member || member.role === "CLIENT") return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    await getPrismaClient().user.update({ where: { id: memberId }, data: body.action === "remove" ? { status: "DISABLED", invitationStatus: member.invitationStatus === "PENDING" ? "REVOKED" : member.invitationStatus } : { status: "ACTIVE", invitationStatus: member.invitationStatus === "REVOKED" ? "PENDING" : member.invitationStatus } });
    return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management] Could not update member status:", error);
    return NextResponse.json({ error: "Could not update this team member in the database." }, { status: 503 });
  }
}
