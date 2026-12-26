import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionToken, sessionCookieOptions } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { identity?: unknown; password?: unknown };
    const identity = typeof body.identity === "string" ? body.identity.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!identity || !password || identity.length > 254 || password.length > 256) return NextResponse.json({ error: "Enter your account and password." }, { status: 400 });

    const user = await getPrismaClient().user.findFirst({
      where: { OR: [{ email: { equals: identity, mode: "insensitive" } }, { username: { equals: identity, mode: "insensitive" } }], status: "ACTIVE", invitationStatus: "ACCEPTED" },
      select: {
        id: true, email: true, username: true, role: true, passwordHash: true,
        adminProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
        employeeProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
        salespersonProfile: { select: { name: true, image: true, title: true } },
        clientProfile: { select: { fullName: true } },
      },
    });
    if (!user?.passwordHash || !(await compare(password, user.passwordHash))) return NextResponse.json({ error: "The account or password is incorrect." }, { status: 401 });

    const profile = user.adminProfile ?? user.employeeProfile ?? user.salespersonProfile;
    const response = NextResponse.json({ user: { id: user.id, email: user.email, username: user.username, name: profile?.name ?? user.clientProfile?.fullName ?? user.email, image: profile?.image ?? null, title: profile?.title ?? null, role: user.role, canManageSite: user.adminProfile?.canManageSite ?? user.employeeProfile?.canManageSite ?? false } });
    response.cookies.set("visionary-session", createSessionToken(user.id), sessionCookieOptions());
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("[auth/login] Sign-in failed:", error);
    return NextResponse.json({ error: "Sign-in is unavailable. Check the database connection and server settings." }, { status: 503 });
  }
}
