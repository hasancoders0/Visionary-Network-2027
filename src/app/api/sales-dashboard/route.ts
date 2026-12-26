import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || user.role !== "SALESPERSON") return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const prisma = getPrismaClient();
    const now = new Date();
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const part = (type: string) => localDate.find((p) => p.type === type)?.value ?? "";
    const start = new Date(part("year") + "-" + part("month") + "-" + part("day") + "T00:00:00+06:00");
    const end = new Date(start.getTime() + 86400000);
    const [leads, opportunities, due, hours, upcoming] = await Promise.all([
      prisma.lead.count({ where: { ownerId: user.id } }),
      prisma.opportunity.count({ where: { ownerId: user.id, stage: { notIn: ["CLOSED_WON", "CLOSED_LOST"] } } }),
      prisma.followUp.count({ where: { ownerId: user.id, status: "SCHEDULED", dueAt: { lt: end }, OR: [{ opportunityId: null }, { opportunity: { ownerId: user.id } }] } }),
      prisma.workSession.aggregate({ where: { userId: user.id, startedAt: { gte: start, lt: end } }, _sum: { durationSeconds: true } }),
      prisma.followUp.findMany({ where: { ownerId: user.id, status: "SCHEDULED", OR: [{ opportunityId: null }, { opportunity: { ownerId: user.id } }] }, select: { id: true, title: true, dueAt: true }, orderBy: { dueAt: "asc" }, take: 5 }),
    ]);
    return NextResponse.json({ metrics: [leads, opportunities, due, Math.floor((hours._sum.durationSeconds ?? 0) / 3600) + "h " + String(Math.floor(((hours._sum.durationSeconds ?? 0) % 3600) / 60)).padStart(2, "0") + "m"], upcoming }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[sales-dashboard] load failed", error);
    return NextResponse.json({ error: "Could not load sales summary." }, { status: 503 });
  }
}
