import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { parseFollowUpDates, reopenLostOpportunity } from "@/features/opportunities/lifecycle";
import { Prisma } from "@/generated/prisma/client";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const body = await request.json() as { id?: string; action?: string; note?: string; reopenAt?: string; dates?: unknown };
    if (!body.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id)) return NextResponse.json({ error: "Invalid opportunity." }, { status: 400 });
    const db = getPrismaClient();
    const item = await db.opportunity.findFirst({ where: { id: body.id, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, select: { id: true, stage: true, owner: { select: { preferredNotificationHour: true } } } });
    if (!item) return NextResponse.json({ error: "Opportunity unavailable." }, { status: 404 });
    if (item.stage !== "CLOSED_LOST") return NextResponse.json({ error: "Only lost opportunities can be reopened." }, { status: 409 });
    if (body.action === "cancel") {
      await db.opportunity.updateMany({ where: { id: item.id, stage: "CLOSED_LOST" }, data: { reopenAt: null, reopenDates: Prisma.DbNull, reopenNote: null } });
      return NextResponse.json({ ok: true });
    }
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!note || note.length > 5000 || !["now", "schedule"].includes(body.action ?? "")) return NextResponse.json({ error: "Add a reopening note." }, { status: 400 });
    const at = body.action === "schedule" && typeof body.reopenAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(body.reopenAt) ? new Date(body.reopenAt + ":00+06:00") : null;
    if (body.action === "schedule" && (!at || !Number.isFinite(at.getTime()) || at.getTime() <= Date.now())) return NextResponse.json({ error: "Choose a future reopening time in Bangladesh time." }, { status: 400 });
    const dates = parseFollowUpDates(body.dates, at?.getTime() ?? Date.now(), item.owner.preferredNotificationHour);
    if (!dates) return NextResponse.json({ error: "Choose one to five distinct follow-up dates after reopening (at the owner’s reminder hour in Bangladesh time)." }, { status: 400 });
    if (at) {
      const result = await db.opportunity.updateMany({ where: { id: item.id, stage: "CLOSED_LOST" }, data: { reopenAt: at, reopenDates: dates, reopenNote: note } });
      if (!result.count) return NextResponse.json({ error: "Opportunity changed. Refresh and try again." }, { status: 409 });
    } else if (!await db.$transaction((tx) => reopenLostOpportunity(tx, item.id, dates, note))) {
      return NextResponse.json({ error: "Opportunity changed or contact is unavailable." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[opportunity-lifecycle]", error);
    return NextResponse.json({ error: "Could not update the opportunity." }, { status: 503 });
  }
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || !["ADMIN", "SALESPERSON"].includes(user.role)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "Invalid opportunity." }, { status: 400 });
  const item = await getPrismaClient().opportunity.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { ownerId: user.id }) }, select: { stage: true, reopenAt: true, reopenDates: true, reopenNote: true } });
  if (!item) return NextResponse.json({ error: "Opportunity unavailable." }, { status: 404 });
  return NextResponse.json({ ...item, reopenAt: item.reopenAt?.toISOString() ?? null }, { headers: { "Cache-Control": "no-store" } });
}
