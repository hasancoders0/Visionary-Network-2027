import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export const dynamic = "force-dynamic";

const roleLabel = { ADMIN: "Admin", EMPLOYEE: "Employee", SALESPERSON: "Salesperson" } as const;
const statusLabel = { INVITED: "Invitation pending", ACTIVE: "Active", ON_LEAVE: "On leave", TERMINATED: "Terminated", DISABLED: "Terminated" } as const;

export async function GET(request: Request) {
  try {
    const actor = await getAuthenticatedUser(request);
    if (!actor) return NextResponse.json({ error: "Please sign in to load the team." }, { status: 401 });
    if (actor.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can view the team directory." }, { status: 403 });

    const records = await getPrismaClient().user.findMany({
      where: { role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] } },
      select: {
        id: true, email: true, username: true, role: true, status: true, updatedAt: true,
        adminProfile: { select: { name: true, title: true, businessEmail: true, canManageSite: true, image: true, phone: true, location: true, bio: true, website: true, linkedinUrl: true, facebookUrl: true, githubUrl: true, portfolioUrl: true, skills: true, publicVisible: true } },
        employeeProfile: { select: { name: true, title: true, businessEmail: true, employmentType: true, canManageSite: true, image: true, phone: true, location: true, bio: true, website: true, linkedinUrl: true, facebookUrl: true, githubUrl: true, portfolioUrl: true, skills: true, publicVisible: true } },
        salespersonProfile: { select: { name: true, title: true, businessEmail: true, employmentType: true, image: true, phone: true, location: true, bio: true, website: true, linkedinUrl: true, facebookUrl: true, githubUrl: true, portfolioUrl: true, skills: true, publicVisible: true } },
      },
      orderBy: [{ createdAt: "asc" }],
    });

    const members = records.map((record) => {
      const profile = record.adminProfile ?? record.employeeProfile ?? record.salespersonProfile;
      const employmentType = record.employeeProfile?.employmentType ?? record.salespersonProfile?.employmentType ?? null;
      return {
        id: record.id,
        name: profile?.name || record.email || "Team member",
        title: profile?.title ?? "",
        email: record.email ?? profile?.businessEmail ?? "",
        username: record.username ?? undefined,
        role: roleLabel[record.role as keyof typeof roleLabel],
        employmentType: employmentType ? employmentType.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) : undefined,
        canManageSite: record.adminProfile?.canManageSite ?? record.employeeProfile?.canManageSite ?? false,
        publicProfile: profile?.publicVisible ?? false,
        profileComplete: Boolean(profile?.name && profile?.title),
        status: statusLabel[record.status],
        ...(record.status === "DISABLED" ? { removedAt: record.updatedAt.toISOString() } : {}),
        image: profile?.image ?? undefined,
        phone: profile?.phone ?? undefined,
        location: profile?.location ?? undefined,
        bio: profile?.bio ?? undefined,
        website: profile?.website ?? undefined,
        skills: profile?.skills ?? [],
        socialLinks: { linkedin: profile?.linkedinUrl ?? undefined, facebook: profile?.facebookUrl ?? undefined, github: profile?.githubUrl ?? undefined, portfolio: profile?.portfolioUrl ?? undefined },
      };
    });
    return NextResponse.json({ members }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management/directory] Could not load members:", error);
    return NextResponse.json({ error: "Could not load team members from the database." }, { status: 503 });
  }
}
