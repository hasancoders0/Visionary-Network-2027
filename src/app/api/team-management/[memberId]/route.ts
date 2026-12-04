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
        id: true, email: true, role: true, status: true,
        adminProfile: true,
        employeeProfile: true,
        salespersonProfile: true,
      },
    });
    if (!member || member.role === "CLIENT") return NextResponse.json({ error: "This team member could not be found." }, { status: 404 });
    const profile = member.adminProfile ?? member.employeeProfile ?? member.salespersonProfile;
    return NextResponse.json({ member: { id: member.id, name: profile?.name ?? "", email: member.email ?? "", businessEmail: profile?.businessEmail ?? "", title: profile?.title ?? "", role: member.role, status: member.status, employmentType: member.employeeProfile?.employmentType ?? member.salespersonProfile?.employmentType ?? null, image: profile?.image ?? null, phone: profile?.phone ?? null, location: profile?.location ?? null, bio: profile?.bio ?? null, website: profile?.website ?? null, linkedinUrl: profile?.linkedinUrl ?? null, facebookUrl: profile?.facebookUrl ?? null, githubUrl: profile?.githubUrl ?? null, portfolioUrl: profile?.portfolioUrl ?? null, skills: profile?.skills ?? [], publicIntroduction: profile?.publicIntroduction ?? null, publicVisible: profile?.publicVisible ?? false, canManageSite: member.adminProfile?.canManageSite ?? member.employeeProfile?.canManageSite ?? false } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management/preview] Could not load team profile:", error);
    return NextResponse.json({ error: "Could not load this team profile from the database." }, { status: 503 });
  }
}
