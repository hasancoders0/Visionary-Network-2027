import type { Prisma } from "@/generated/prisma/client";

export const CONTINUOUS_TRACKING_LIMIT_SECONDS = 12 * 60 * 60;

// Serialize token replacement and tracking writes for this account.
export async function lockTrackingAccount(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
}
