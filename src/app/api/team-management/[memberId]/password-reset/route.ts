import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { sendAccountRecoveryEmail } from "@/lib/email/workspace-mailer";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ memberId: string }> }) {
  const actor = await getAuthenticatedUser(request);
  if (!actor) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (actor.role !== "ADMIN") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const { memberId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId))
    return NextResponse.json({ error: "Team member not found." }, { status: 404 });

  let url: URL;
  try {
    url = new URL("/reset-account", process.env.APP_BASE_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : ""));
    if (url.protocol !== "https:" && !(process.env.NODE_ENV === "development" && url.hostname === "localhost")) throw new Error();
  } catch { return NextResponse.json({ error: "Account recovery URL is not configured." }, { status: 503 }); }

  const db = getPrismaClient();
  const member = await db.user.findUnique({ where: { id: memberId }, select: { email: true, role: true, status: true, invitationStatus: true } });
  if (!member || member.role === "CLIENT") return NextResponse.json({ error: "Team member not found." }, { status: 404 });
  if (member.status !== "ACTIVE" || member.invitationStatus !== "ACCEPTED" || !member.email)
    return NextResponse.json({ error: "Only active members with an accepted invitation can reset their password." }, { status: 400 });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const updated = await db.user.updateMany({
    where: { id: memberId, status: "ACTIVE", invitationStatus: "ACCEPTED", OR: [{ recoveryRequestedAt: null }, { recoveryRequestedAt: { lt: new Date(now.getTime() - 60000) } }] },
    data: { recoveryTokenHash: tokenHash, recoveryExpiresAt: new Date(now.getTime() + 30 * 60000), recoveryRequestedAt: now },
  });
  if (!updated.count) return NextResponse.json({ error: "Please wait one minute before sending another link." }, { status: 429 });
  url.searchParams.set("token", token);
  try { await sendAccountRecoveryEmail(member.email, url.toString()); }
  catch {
    await db.user.updateMany({ where: { id: memberId, recoveryTokenHash: tokenHash }, data: { recoveryTokenHash: null, recoveryExpiresAt: null, recoveryRequestedAt: null } });
    return NextResponse.json({ error: "Could not send the reset email. Check workspace email settings." }, { status: 503 });
  }
  return NextResponse.json({ sent: true }, { headers: { "Cache-Control": "no-store" } });
}
