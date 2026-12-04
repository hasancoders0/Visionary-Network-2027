import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

const prismaGlobal = globalThis as typeof globalThis & { visionaryPrisma?: PrismaClient };

export function getPrismaClient() {
  if (prismaGlobal.visionaryPrisma) return prismaGlobal.visionaryPrisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");

  const adapter = new PrismaNeon({ connectionString });
  prismaGlobal.visionaryPrisma = new PrismaClient({ adapter });
  return prismaGlobal.visionaryPrisma;
}
