import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { isNotificationHour } from "@/features/follow-ups/notification-hour";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const row = await getPrismaClient().user.findUnique({ where: { id: user.id }, select: { preferredNotificationHour: true } });
  return NextResponse.json({ hour: row?.preferredNotificationHour ?? 9 }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null) as { hour?: unknown } | null;
  if (!isNotificationHour(body?.hour)) return NextResponse.json({ error: "Choose a valid hour." }, { status: 400 });
  await getPrismaClient().user.update({ where: { id: user.id }, data: { preferredNotificationHour: body.hour } });
  return NextResponse.json({ hour: body.hour });
}
