import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view database records." }, { status: 401 });
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Only administrators can view the database overview." }, { status: 403 });

    const prisma = getPrismaClient();
    const readers: { name: string; load: () => Promise<unknown[]> }[] = [
      { name: "Users · sign-in and invitations", load: () => prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, email: true, username: true, role: true, status: true, invitationStatus: true, invitedById: true, createdAt: true, updatedAt: true } }) },
      { name: "Admin profiles", load: () => prisma.adminProfile.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Employee profiles", load: () => prisma.employeeProfile.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Salesperson profiles", load: () => prisma.salespersonProfile.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Clients", load: () => prisma.clientProfile.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Site settings", load: () => prisma.siteSettings.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Categories", load: () => prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }) },
      { name: "Services", load: () => prisma.service.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Products", load: () => prisma.product.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Tools", load: () => prisma.tool.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Blogs", load: () => prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Case studies", load: () => prisma.caseStudy.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Service areas", load: () => prisma.serviceArea.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Leads", load: () => prisma.lead.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Opportunities", load: () => prisma.opportunity.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Projects", load: () => prisma.project.findMany({ orderBy: { updatedAt: "desc" } }) },
      { name: "Tasks", load: () => prisma.task.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Todos", load: () => prisma.todo.findMany({ orderBy: { createdAt: "desc" } }) },
      { name: "Follow-ups", load: () => prisma.followUp.findMany({ orderBy: { dueAt: "asc" } }) },
    ];
    const tables: { name: string; count: number; rows: unknown[] }[] = [];
    for (const reader of readers) {
      const rows = await reader.load();
      tables.push({ name: reader.name, count: rows.length, rows });
    }

    return NextResponse.json({ tables }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/database-records] Could not read database tables:", error);
    return NextResponse.json({ error: "Could not read database records. Confirm migrations are applied and the Prisma client is generated." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
