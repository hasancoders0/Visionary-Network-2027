import { cache } from "react";
import { getPrismaClient } from "@/lib/database/prisma";

export type CatalogKind = "products" | "tools" | "case-studies" | "service-areas";
export type CatalogPage = {
  title: string; description: string; metaTitle: string | null; metaDescription: string | null;
  image: string | null; alt: string | null; html?: string | null;
  sections?: { title: string; text: string }[]; externalUrl?: string | null;
};
export const getCatalogPage = cache(async (kind: CatalogKind, slug: string): Promise<CatalogPage | null> => {
  const db = getPrismaClient();
  if (kind === "products") {
    const r = await db.product.findFirst({ where: { slug, status: "PUBLISHED" } });
    return r && { title: r.title, description: r.summary, metaTitle: r.metaTitle, metaDescription: r.metaDescription, image: r.thumbnailUrl, alt: r.thumbnailAlt, html: r.descriptionHtml, externalUrl: r.externalUrl };
  }
  if (kind === "tools") {
    const r = await db.tool.findFirst({ where: { slug, status: "PUBLISHED" } });
    return r && { title: r.title, description: r.summary, metaTitle: r.metaTitle, metaDescription: r.metaDescription, image: r.thumbnailUrl, alt: r.thumbnailAlt, externalUrl: r.externalUrl };
  }
  if (kind === "case-studies") {
    const r = await db.caseStudy.findFirst({ where: { slug, status: "PUBLISHED", clientApproved: true } });
    return r && { title: r.title, description: r.challenge, metaTitle: r.metaTitle, metaDescription: r.metaDescription, image: r.thumbnailUrl, alt: r.thumbnailAlt, sections: [
      { title: "Challenge", text: r.challenge }, { title: "Approach", text: r.approach }, { title: "Delivered work", text: r.deliveredWork },
      ...(r.approvedOutcome ? [{ title: "Outcome", text: r.approvedOutcome }] : [])
    ] };
  }
  const r = await db.serviceArea.findFirst({ where: { slug, status: "PUBLISHED", coverageVerified: true } });
  return r && { title: r.name, description: r.introduction, metaTitle: r.metaTitle, metaDescription: r.metaDescription, image: r.thumbnailUrl, alt: r.thumbnailAlt, html: r.contentHtml };
});
