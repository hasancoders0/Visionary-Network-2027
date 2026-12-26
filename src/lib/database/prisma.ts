import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Change this key when regenerating the client after a schema change so Next
// development reloads cannot retain a client with the previous data model.
const prismaGlobal = globalThis as typeof globalThis & { visionaryPrismaHeaderV7?: PrismaClient };

export function getPrismaClient() {
  if (prismaGlobal.visionaryPrismaHeaderV7) return prismaGlobal.visionaryPrismaHeaderV7;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");

  const adapter = process.env.DATABASE_DRIVER === "postgres"
    ? new PrismaPg({ connectionString })
    : new PrismaNeon({ connectionString });
  prismaGlobal.visionaryPrismaHeaderV7 = new PrismaClient({ adapter });
  return prismaGlobal.visionaryPrismaHeaderV7;
}




