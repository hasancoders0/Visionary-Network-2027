import { z } from "zod";
import { getPrismaClient } from "@/lib/database/prisma";

const productSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: z.string().trim().min(1).max(240),
  descriptionHtml: z.string().max(100_000),
  categoryId: z.string().uuid().nullable(),
  thumbnailUrl: z.string().max(4000).nullable(),
  thumbnailAlt: z.string().max(300),
  gallery: z.array(z.object({ url: z.string().max(4000), name: z.string().max(300), alt: z.string().max(300) })).max(30),
  price: z.string().max(32).refine((value) => !value || /^\d+(?:\.\d{1,2})?$/.test(value), "Price must be a valid amount."),
  currency: z.enum(["USD", "EUR", "GBP", "BDT", "AED"]),
  externalUrl: z.string().trim().max(4000).refine((value) => !value || /^https?:\/\//i.test(value), "Enter an external link starting with http:// or https://."),
  tags: z.array(z.string().trim().min(1).max(80)).max(50),
  metaTitle: z.string().max(70),
  metaDescription: z.string().max(170),
  primaryKeyword: z.string().max(180),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export async function parseProductBody(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return { error: "Request body must be valid JSON." } as const; }
  const result = productSchema.safeParse(body);
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Check the product fields and try again." } as const;
  if (result.data.categoryId) {
    const category = await getPrismaClient().category.findFirst({ where: { id: result.data.categoryId, contentType: "PRODUCT", isVisible: true }, select: { id: true } });
    if (!category) return { error: "Choose a valid product category." } as const;
  }
  return { data: result.data } as const;
}
