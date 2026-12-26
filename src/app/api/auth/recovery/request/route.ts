import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { sendAccountRecoveryEmail } from "@/lib/email/workspace-mailer";

export const runtime = "nodejs";
export async function POST() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const base = process.env.APP_BASE_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
  let url: URL;
  try {
    url = new URL("/reset-account", base);
    if (url.protocol !== "https:" && !(process.env.NODE_ENV === "development" && url.hostname === "localhost")) throw new Error();
  } catch { return NextResponse.json({ error: "Account recovery URL is not configured." }, { status: 503 }); }
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const db = getPrismaClient();
  const updated = await db.user.updateMany({
    where: { id: user.id, OR: [{ recoveryRequestedAt: null }, { recoveryRequestedAt: { lt: new Date(now.getTime() - 60000) } }] },
    data: { recoveryTokenHash: tokenHash, recoveryExpiresAt: new Date(now.getTime() + 30 * 60000), recoveryRequestedAt: now },
  });
  if (!updated.count) return NextResponse.json({ error: "Please wait one minute before requesting another link." }, { status: 429 });
  url.searchParams.set("token", token);
  try { await sendAccountRecoveryEmail(user.email, url.toString()); }
  catch {
    await db.user.updateMany({ where: { id: user.id, recoveryTokenHash: tokenHash }, data: { recoveryTokenHash: null, recoveryExpiresAt: null, recoveryRequestedAt: null } });
    return NextResponse.json({ error: "Could not send the recovery email. Check workspace email settings." }, { status: 503 });
  }
  return NextResponse.json({ sent: true }, { headers: { "Cache-Control": "no-store" } });
}
