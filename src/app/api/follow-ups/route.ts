import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { processDueReopens } from "@/features/opportunities/lifecycle";

function assignedFollowUps(userId: string): Prisma.FollowUpWhereInput {
  return { ownerId: userId, OR: [{ opportunityId: null }, { opportunity: { ownerId: userId } }] };
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role === "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const personal = new URL(request.url).searchParams.get("personal") === "1";
    await processDueReopens(user.role === "ADMIN" && !personal ? undefined : user.id);
    const rows = await getPrismaClient().followUp.findMany({
      where: user.role === "ADMIN" ? personal ? { ownerId: user.id } : {} : assignedFollowUps(user.id),
      include: {
        owner: { select: { email: true, adminProfile: { select: { name: true } }, employeeProfile: { select: { name: true } }, salespersonProfile: { select: { name: true } } } },
        opportunity: { include: { service: { select: { title: true } }, lead: { select: { contactName: true } }, client: { select: { fullName: true } } } },
      },
      orderBy: { dueAt: "asc" },
    });
    return NextResponse.json({ records: rows.map((row) => ({
      id: row.id, title: row.title, projectId: row.projectId, dueAt: row.dueAt.toISOString(), channel: row.channel, status: row.status,
      ownerName: row.owner.adminProfile?.name ?? row.owner.salespersonProfile?.name ?? row.owner.employeeProfile?.name ?? row.owner.email ?? "Team member",
      contactName: row.contactName || row.opportunity?.client?.fullName || row.opportunity?.lead?.contactName || "",
      contactEmail: row.contactEmail ?? "", contactPhone: row.contactPhone ?? "",
      opportunity: row.opportunity ? { id: row.opportunity.id, service: row.opportunity.service?.title ?? row.opportunity.serviceTypeSnapshot ?? "", stage: row.opportunity.stage, value: row.opportunity.estimatedValue.toString(), currency: row.opportunity.currency } : null,
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[follow-ups] load failed", error);
    return NextResponse.json({ error: "Could not load follow-ups." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role === "CLIENT") return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const body = await request.json() as { id?: string; status?: string };
    if (!body.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id) || !["COMPLETED", "CANCELLED"].includes(body.status ?? "")) return NextResponse.json({ error: "Invalid follow-up update." }, { status: 400 });
    const updated = await getPrismaClient().followUp.updateMany({ where: { id: body.id, status: "SCHEDULED", ...(user.role === "ADMIN" ? {} : assignedFollowUps(user.id)) }, data: { status: body.status as "COMPLETED" | "CANCELLED", deliveryEligible: false } });
    if (!updated.count) return NextResponse.json({ error: "Follow-up unavailable or already completed." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[follow-ups] update failed", error);
    return NextResponse.json({ error: "Could not update follow-up." }, { status: 503 });
  }
}
