import type { Prisma } from "@/generated/prisma/client";

export function pendingClientAccount(preferences: Prisma.JsonValue | null) {
  const data = preferences && typeof preferences === "object" && !Array.isArray(preferences) ? preferences : {};
  return {
    accountEmail: typeof data.pendingAccountEmail === "string" ? data.pendingAccountEmail : "",
    username: typeof data.pendingUsername === "string" ? data.pendingUsername : "",
  };
}

export function withPendingClientAccount(preferences: Prisma.JsonValue | null, accountEmail: string, username: string): Prisma.InputJsonObject {
  const data = preferences && typeof preferences === "object" && !Array.isArray(preferences) ? preferences : {};
  return { ...data, pendingAccountEmail: accountEmail, pendingUsername: username };
}
