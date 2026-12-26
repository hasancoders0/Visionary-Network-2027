import { getPrismaClient } from "@/lib/database/prisma";
import { type PackageDetails } from "./request-preview-store";

export type PackageKey = "basic" | "standard" | "premium";
export function isPackageKey(value: unknown): value is PackageKey {
  return value === "basic" || value === "standard" || value === "premium";
}

export async function getInquiryPackage(slug: string, key: PackageKey) {
  if (!slug) return null;
  const service = await getPrismaClient().service.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { title: true, packages: true },
  });
  if (!service || !service.packages || typeof service.packages !== "object" || Array.isArray(service.packages)) return null;
  const offer = service.packages[key];
  if (!offer || typeof offer !== "object" || Array.isArray(offer)) return null;
  const field = (name: string) => {
    const value = offer[name];
    return typeof value === "string" || typeof value === "number" ? String(value).slice(0, 5000) : "";
  };
  const details: PackageDetails = {
    key, name: field("name") || key, description: field("description"),
    price: field("price"), deliveryDays: field("deliveryDays"),
    revisions: field("revisions"), features: field("features"),
  };
  return { serviceTitle: service.title, details };
}
