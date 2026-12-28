import { pendingClientAccount } from "@/features/clients/pending-client-account";
import { createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionToken, sessionCookieOptions } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }

async function findInvitation(token: string) {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  return getPrismaClient().user.findUnique({
    where: { invitationTokenHash: tokenHash(token) },
    select: {
      id: true, email: true, role: true, invitationStatus: true, invitationExpiresAt: true,
      adminProfile: { select: { name: true, title: true } },
      employeeProfile: { select: { name: true, title: true, employmentType: true, businessEmail: true } },
      salespersonProfile: { select: { name: true, title: true, employmentType: true, businessEmail: true } },
      clientProfile: { select: { fullName: true, profilePreferences: true } },
    },
  });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  try {
    const invitation = await findInvitation(token);
    if (!invitation || invitation.invitationStatus !== "PENDING" || !invitation.invitationExpiresAt || invitation.invitationExpiresAt <= new Date()) {
      return NextResponse.json({ error: "This invitation is invalid or has expired. Ask your administrator for a new one." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const profile = invitation.adminProfile ?? invitation.employeeProfile ?? invitation.salespersonProfile;
    return NextResponse.json({ invitation: {
      suggestedUsername: pendingClientAccount(invitation.clientProfile?.profilePreferences ?? null).username,
      email: invitation.email,
      name: profile?.name ?? invitation.clientProfile?.fullName ?? invitation.email,
      role: invitation.role,
      title: profile?.title ?? null,
      employmentType: invitation.employeeProfile?.employmentType ?? invitation.salespersonProfile?.employmentType ?? null,
      businessEmail: invitation.employeeProfile?.businessEmail ?? invitation.salespersonProfile?.businessEmail ?? null,
    } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[invitations/accept] Could not load invitation:", error);
    return NextResponse.json({ error: "Could not verify this invitation right now." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Account details are invalid." }, { status: 400 }); }
  const token = typeof body.token === "string" ? body.token : "";
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !/^[a-zA-Z0-9._-]{3,32}$/.test(username) || password.length < 8 || password.length > 256) {
    return NextResponse.json({ error: "Choose a username (3–32 characters) and password (8–256 characters)." }, { status: 400 });
  }

  const prisma = getPrismaClient();
  try {
    const invitation = await findInvitation(token);
    if (!invitation || invitation.invitationStatus !== "PENDING" || !invitation.invitationExpiresAt || invitation.invitationExpiresAt <= new Date()) {
      return NextResponse.json({ error: "This invitation is invalid or has expired. Ask your administrator for a new one." }, { status: 404 });
    }
    const passwordHash = await hash(password, 12);
    await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: invitation.id, invitationTokenHash: tokenHash(token), invitationStatus: "PENDING", invitationExpiresAt: { gt: new Date() } },
        data: { username, passwordHash, status: "ACTIVE", invitationStatus: "ACCEPTED", invitationAcceptedAt: new Date(), invitationTokenHash: null, invitationExpiresAt: null },
      });
      if (updated.count !== 1) throw new Error("This invitation has already been used or expired.");
      if (invitation.role === "CLIENT") await tx.clientProfile.updateMany({ where: { userId: invitation.id }, data: { registrationStatus: "REGISTERED" } });
    });
    const response = NextResponse.json({ accepted: true, redirectTo: "/dashboard" });
    response.cookies.set("visionary-session", createSessionToken(invitation.id), sessionCookieOptions());
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("[invitations/accept] Could not accept invitation:", error);
    const message = error instanceof Error && (error.message.includes("Unique constraint") || error.message.includes("already been used"))
      ? "That username is already in use, or this invitation is no longer available."
      : "Could not create the account. Please try again.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
