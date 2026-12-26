import { createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/database/prisma";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) || !/^[a-zA-Z0-9._-]{3,32}$/.test(username) || password.length < 8 || password.length > 256)
    return NextResponse.json({ error: "Use a valid recovery link, a 3–32 character username and a password of at least 8 characters." }, { status: 400 });
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const db = getPrismaClient();
  const valid = await db.user.findFirst({ where: { recoveryTokenHash: tokenHash, recoveryExpiresAt: { gt: new Date() }, status: "ACTIVE" }, select: { id: true } });
  if (!valid) return NextResponse.json({ error: "This recovery link has expired or has already been used." }, { status: 400 });
  const passwordHash = await hash(password, 12);
  try {
    const result = await db.user.updateMany({
      where: { id: valid.id, recoveryTokenHash: tokenHash, recoveryExpiresAt: { gt: new Date() }, status: "ACTIVE" },
      data: { username, passwordHash, passwordChangedAt: new Date(), recoveryTokenHash: null, recoveryExpiresAt: null, recoveryRequestedAt: null, activeExtensionSessionId: null, activeExtensionSessionExpiresAt: null },
    });
    if (!result.count) return NextResponse.json({ error: "This recovery link has expired or has already been used." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That username is already in use." }, { status: 409 });
    return NextResponse.json({ error: "Could not reset the account." }, { status: 503 });
  }
}
