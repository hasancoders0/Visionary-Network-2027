import { z } from "zod";
import { getPrismaClient } from "@/lib/database/prisma";

const offerPackageSchema = z.object({ name: z.string().max(120), description: z.string().max(1000), price: z.string().max(32).refine((value) => !value || /^\d+(?:\.\d{1,2})?$/.test(value), "Price must be a positive number."), deliveryDays: z.string().max(16).refine((value) => /^\d+$/.test(value), "Delivery days must be a whole number."), revisions: z.string().max(16).refine((value) => /^\d+$/.test(value), "Revisions must be a whole number."), features: z.string().max(5000) });
export const serviceSchema = z.object({ title: z.string().trim().min(1).max(180), slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), summary: z.string().trim().min(1).max(240), descriptionHtml: z.string().max(100_000), categoryId: z.string().uuid().nullable().optional(), thumbnailUrl: z.string().max(4000).nullable(), thumbnailAlt: z.string().max(300), gallery: z.array(z.object({ url: z.string().max(4000), name: z.string().max(300), alt: z.string().max(300) })).max(30), packages: z.object({ basic: offerPackageSchema, standard: offerPackageSchema, premium: offerPackageSchema }), faqs: z.array(z.object({ question: z.string().max(1000), answer: z.string().max(5000) })).max(50), requirements: z.array(z.string().trim().min(1).max(500)).max(50), tags: z.array(z.string().trim().min(1).max(80)).max(50), metaTitle: z.string().max(70), metaDescription: z.string().max(170), primaryKeyword: z.string().max(180), featured: z.boolean(), status: z.enum(["DRAFT", "PUBLISHED"]) });

export async function parseServiceBody(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return { error: "Request body must be valid JSON." } as const; }
  const result = serviceSchema.safeParse(body);
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Check the service fields and try again." } as const;
  if (result.data.categoryId) {
    const category = await getPrismaClient().category.findFirst({ where: { id: result.data.categoryId, contentType: "SERVICE", isVisible: true }, select: { id: true } });
    if (!category) return { error: "Choose a valid service category." } as const;
  }
  return { data: result.data } as const;
}
