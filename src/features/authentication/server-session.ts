import { cache } from "react";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getPrismaClient } from "@/lib/database/prisma";

const COOKIE_NAME = "visionary-session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
export const EXTENSION_SESSION_TTL_SECONDS = 60 * 60 * 12;
const AUTH_ROLES = ["ADMIN", "EMPLOYEE", "SALESPERSON", "CLIENT"] as const;

export type AuthRole = (typeof AUTH_ROLES)[number];
export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: AuthRole;
  title: string | null;
  canManageSite: boolean;
  extensionSessionId?: string;
};

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return secret;
}

function sign(value: string) {
  return createHmac("sha256", authSecret()).update(value).digest("base64url");
}

export function createSessionToken(userId: string) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, iat: Date.now(), exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function createExtensionSessionToken(userId: string, sessionId: string, expiresAt: Date) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, sid: sessionId, exp: Math.floor(expiresAt.getTime() / 1000), aud: "visionary-extension" })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readSignedToken(token: string | undefined) {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; sid?: string; exp?: number; aud?: string; iat?: number };
    return value.sub && value.exp && value.exp > Date.now() / 1000 ? value : null;
  } catch {
    return null;
  }
}

function readSessionToken(token: string | undefined) {
  const value = readSignedToken(token);
  return value && !value.aud ? value.sub ?? null : null;
}

function readExtensionSessionToken(token: string | undefined) {
  const value = readSignedToken(token);
  return value?.aud === "visionary-extension" && value.sid ? { userId: value.sub ?? null, sessionId: value.sid } : null;
}

export function sessionCookieOptions() {
  return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_SECONDS };
}

async function readAuthenticatedUser(request?: Request): Promise<AuthUser | null> {
  const bearer = request?.headers.get("authorization");
  let userId: string | null;
  let extensionSessionId: string | undefined;
  let sessionIssuedAt: number | undefined;
  if (bearer?.startsWith("Bearer ")) {
    const extensionSession = readExtensionSessionToken(bearer.slice(7).trim());
    userId = extensionSession?.userId ?? null;
    extensionSessionId = extensionSession?.sessionId;
  } else {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    userId = readSessionToken(token);
    sessionIssuedAt = readSignedToken(token)?.iat;
  }
  if (!userId) return null;
  const user = await getPrismaClient().user.findUnique({
    where: { id: userId },
    select: {
      id: true, email: true, role: true, status: true, invitationStatus: true,
      passwordChangedAt: true, activeExtensionSessionId: true, activeExtensionSessionExpiresAt: true,
      adminProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
      employeeProfile: { select: { name: true, image: true, title: true, canManageSite: true } },
      salespersonProfile: { select: { name: true, image: true, title: true } },
      clientProfile: { select: { fullName: true } },
    },
  });
  if (!user || user.status !== "ACTIVE" || user.invitationStatus !== "ACCEPTED" || !user.email || !AUTH_ROLES.includes(user.role)) return null;
  if (!extensionSessionId && user.passwordChangedAt && (!sessionIssuedAt || sessionIssuedAt < user.passwordChangedAt.getTime())) return null;
  if (extensionSessionId && (user.activeExtensionSessionId !== extensionSessionId || !user.activeExtensionSessionExpiresAt || user.activeExtensionSessionExpiresAt.getTime() <= Date.now())) return null;
  const profile = user.adminProfile ?? user.employeeProfile ?? user.salespersonProfile;
  return { id: user.id, name: profile?.name ?? user.clientProfile?.fullName ?? user.email, email: user.email, image: profile?.image ?? null, role: user.role, title: profile?.title ?? null, canManageSite: user.adminProfile?.canManageSite ?? user.employeeProfile?.canManageSite ?? false, ...(extensionSessionId ? { extensionSessionId } : {}) };
}

export const authCookieName = COOKIE_NAME;

// React cache deduplicates cookie-based authentication within a server render.
const getRenderUser = cache(() => readAuthenticatedUser());
export function getAuthenticatedUser(request?: Request) {
  return request ? readAuthenticatedUser(request) : getRenderUser();
}
