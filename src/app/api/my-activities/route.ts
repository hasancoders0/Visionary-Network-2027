import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  try {
    const sessions = await getPrismaClient().workSession.findMany({
      where: { userId: user.id, endedAt: { not: null } },
      orderBy: { startedAt: "desc" }, take: 50,
      select: { id: true, startedAt: true, endedAt: true, durationSeconds: true, note: true, project: { select: { id: true, name: true } } },
    });
    return NextResponse.json({ sessions }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load your activities." }, { status: 503 });
  }
}
