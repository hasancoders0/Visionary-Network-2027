import { compare } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { createExtensionSessionToken, EXTENSION_SESSION_TTL_SECONDS } from "@/features/authentication/server-session";
import { extensionCorsJson, extensionCorsOptions } from "@/lib/http/extension-cors";
import { getPrismaClient } from "@/lib/database/prisma";
import { lockTrackingAccount } from "@/features/work-diary/tracking-policy";

export async function OPTIONS(request: Request) {
  return extensionCorsOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { identity?: unknown; password?: unknown };
    const identity = typeof body.identity === "string" ? body.identity.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!identity || !password || identity.length > 254 || password.length > 256) {
      return extensionCorsJson(request, { error: "Enter your account and password." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const user = await getPrismaClient().user.findFirst({
      where: { OR: [{ email: identity }, { username: identity }], status: "ACTIVE", invitationStatus: "ACCEPTED" },
      select: {
        id: true, email: true, username: true, role: true, passwordHash: true,
        adminProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
        employeeProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
        salespersonProfile: { select: { name: true, image: true, title: true } },
        clientProfile: { select: { fullName: true } },
      },
    });
    if (!user?.passwordHash || !(await compare(password, user.passwordHash))) {
      return extensionCorsJson(request, { error: "The account or password is incorrect." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + EXTENSION_SESSION_TTL_SECONDS * 1000);
    const sessionId = randomUUID();
    await getPrismaClient().$transaction(async tx => {
      await lockTrackingAccount(tx, user.id);
      await tx.user.update({ where: { id: user.id }, data: { activeExtensionSessionId: sessionId, activeExtensionSessionExpiresAt: expiresAt } });
      // The previous browser cannot submit after revocation. Close its unconfirmed
      // open segments at their start; completed checkpoints remain intact.
      const open = await tx.workSession.findMany({ where: { userId: user.id, endedAt: null, source: "TRACKED" }, select: { id: true, startedAt: true } });
      for (const segment of open) await tx.workSession.update({ where: { id: segment.id }, data: { endedAt: segment.startedAt, durationSeconds: 0 } });
    }, { timeout: 20000 });

    const profile = user.adminProfile ?? user.employeeProfile ?? user.salespersonProfile;
    return extensionCorsJson(request, {
      token: createExtensionSessionToken(user.id, sessionId, expiresAt),
      expiresAt: expiresAt.getTime(),
      user: { id: user.id, email: user.email, username: user.username, name: profile?.name ?? user.clientProfile?.fullName ?? user.email, image: profile?.image ?? null, title: profile?.title ?? null, role: user.role, canManageSite: user.adminProfile?.canManageSite ?? user.employeeProfile?.canManageSite ?? false },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[auth/extension-login] Sign-in failed:", error);
    return extensionCorsJson(request, { error: "Sign-in is unavailable. Check the database connection and server settings." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
