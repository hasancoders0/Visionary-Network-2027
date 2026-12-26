import type { MetadataRoute } from "next";
import { getPrismaClient } from "@/lib/database/prisma";
import { absoluteUrl, indexableSite } from "@/lib/seo/public-seo";
import { getPublicTeamProfiles } from "@/lib/public-team";

export const revalidate = 900;
const staticPaths = ["/", "/about", "/services", "/products", "/tools", "/blogs", "/case-studies", "/service-areas", "/team", "/contact", "/faq", "/project-request", "/privacy-policy", "/terms-and-conditions", "/payment-policy", "/time-tracker-extension"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexableSite()) return [];
  const base = staticPaths.map(path => ({ url: absoluteUrl(path) }));
  const db = getPrismaClient();
  const [services, blogs, products, tools, cases, areas, team] = await Promise.all([
    db.service.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.blogPost.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.tool.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.caseStudy.findMany({ where: { status: "PUBLISHED", clientApproved: true }, select: { slug: true, updatedAt: true } }),
    db.serviceArea.findMany({ where: { status: "PUBLISHED", coverageVerified: true }, select: { slug: true, updatedAt: true } }),
    getPublicTeamProfiles()
  ]);
  const groups = [["services", services], ["blogs", blogs], ["products", products], ["tools", tools], ["case-studies", cases], ["service-areas", areas]] as const;
  return [...base, ...groups.flatMap(([prefix, rows]) => rows.map(row => ({ url: absoluteUrl("/" + prefix + "/" + encodeURIComponent(row.slug)), lastModified: row.updatedAt }))), ...team.map(member => ({ url: absoluteUrl("/team/" + encodeURIComponent(member.slug)) }))];
}
