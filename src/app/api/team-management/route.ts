import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to load the team." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only an administrator can assign project team members." }, { status: 403 });

    const members = await getPrismaClient().user.findMany({
      where: { role: { in: ["ADMIN", "EMPLOYEE", "SALESPERSON"] }, status: "ACTIVE" },
      select: {
        id: true,
        email: true,
        role: true,
        adminProfile: { select: { name: true, title: true } },
        employeeProfile: { select: { name: true, title: true } },
        salespersonProfile: { select: { name: true, title: true } },
      },
      orderBy: { email: "asc" },
    });
    return NextResponse.json({ members: members.map((member) => ({
      id: member.id,
      email: member.email ?? "",
      name: member.adminProfile?.name ?? member.employeeProfile?.name ?? member.salespersonProfile?.name ?? member.email ?? "Team member",
      title: member.adminProfile?.title ?? member.employeeProfile?.title ?? member.salespersonProfile?.title ?? "",
      role: member.role === "ADMIN" ? "Admin" : member.role === "EMPLOYEE" ? "Employee" : "Salesperson",
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[team-management] Could not load project team options:", error);
    return NextResponse.json({ error: "Could not load active team members." }, { status: 503 });
  }
}
