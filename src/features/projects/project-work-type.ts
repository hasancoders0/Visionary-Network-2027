import type { Prisma } from "@/generated/prisma/client";

export const INTERNAL_PROJECT_EMAIL = "internal-projects@workspace.invalid";
export type ProjectWorkType = "CLIENT" | "INTERNAL";

// The existing project schema requires a client relation. Keep the internal
// workspace record separate from actual client contacts.
export function getInternalProjectAccount(transaction: Prisma.TransactionClient) {
  return transaction.clientProfile.upsert({
    where: { email: INTERNAL_PROJECT_EMAIL },
    create: { fullName: "Visionary Network (Internal)", email: INTERNAL_PROJECT_EMAIL, source: "INTERNAL" },
    update: {},
    select: { id: true },
  });
}
