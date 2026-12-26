import { z } from "zod";
import { getPrismaClient } from "@/lib/database/prisma";

export const catalogKinds = ["tools", "blogs", "case-studies", "service-areas"] as const;
export type CatalogKind = (typeof catalogKinds)[number];
const base = { title: z.string().trim().min(1).max(180), slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), summary: z.string().trim().min(1).max(4000), thumbnailUrl: z.string().max(4000).nullable(), thumbnailAlt: z.string().max(300), metaTitle: z.string().max(70), metaDescription: z.string().max(170), categoryId: z.string().uuid().nullable(), status: z.enum(["DRAFT", "PUBLISHED"]) };
const schemas = {
  tools: z.object({ ...base, externalUrl: z.string().trim().url().max(4000) }),
  blogs: z.object({ ...base, summary: z.string().max(1000), contentHtml: z.string().max(100000), tags: z.array(z.string().max(80)).max(50), featured: z.boolean(), primaryKeyword: z.string().max(180) }),
  "case-studies": z.object({ ...base, summary: z.string().max(100000), clientDisplayName: z.string().max(180), clientApproved: z.boolean(), challenge: z.string().max(100000), approach: z.string().max(10000), deliveredWork: z.string().max(10000), approvedOutcome: z.string().max(10000), tags: z.array(z.string().max(80)).max(50), gallery: z.array(z.object({url:z.string().max(4000),name:z.string().max(300),alt:z.string().max(300)})).max(30) }),
  "service-areas": z.object({ ...base, summary: z.string().max(100000), country: z.string().trim().max(120), region: z.string().max(120), city: z.string().max(120), contentHtml: z.string().max(100000), primaryKeyword: z.string().max(180), coverageVerified: z.boolean() }),
};
export type CatalogInput = z.infer<(typeof schemas)[CatalogKind]>;
export function validateCatalogInput(kind: CatalogKind, input: unknown) { return schemas[kind].safeParse(input); }

const delegates: Record<CatalogKind, string> = { tools: "tool", blogs: "blogPost", "case-studies": "caseStudy", "service-areas": "serviceArea" };
const titleFields: Record<CatalogKind, string> = { tools: "title", blogs: "title", "case-studies": "title", "service-areas": "name" };
export function normalizeCatalogRecord(kind: CatalogKind, record: Record<string, unknown>) {
  const titleField = titleFields[kind];
  return { ...record, title: record[titleField], summary: kind === "blogs" ? record.excerpt : kind === "case-studies" ? record.approvedOutcome || record.challenge : kind === "service-areas" ? record.introduction : record.summary };
}
export async function listCatalogRecords(kind: CatalogKind) {
  const model = (getPrismaClient() as unknown as Record<string, { findMany: (args: unknown) => Promise<Record<string, unknown>[]> }>)[delegates[kind]];
  const records = await model.findMany({ orderBy: { updatedAt: "desc" }, include: { category: { select: { name: true } } } });
  return records.map((record) => normalizeCatalogRecord(kind, record));
}
export async function findCatalogRecord(kind: CatalogKind, id: string) {
  const model = (getPrismaClient() as unknown as Record<string, { findUnique: (args: unknown) => Promise<Record<string, unknown> | null> }>)[delegates[kind]];
  const record = await model.findUnique({ where: { id } });
  return record ? normalizeCatalogRecord(kind, record) : null;
}
function dbData(kind: CatalogKind, input: Record<string, unknown>) {
  const common = { slug: input.slug, categoryId: input.categoryId || null, thumbnailUrl: input.thumbnailUrl || null, thumbnailAlt: input.thumbnailAlt || null, metaTitle: input.metaTitle || null, metaDescription: input.metaDescription || null, status: input.status, publishedAt: input.status === "PUBLISHED" ? new Date() : null };
  if (kind === "tools") return { ...common, title: input.title, summary: input.summary, externalUrl: input.externalUrl };
  if (kind === "blogs") return { ...common, title: input.title, excerpt: input.summary, contentHtml: input.contentHtml, tags: input.tags, featured: input.featured, primaryKeyword: input.primaryKeyword || null };
  if (kind === "case-studies") return { ...common, title: input.title, clientDisplayName: input.clientDisplayName || null, clientApproved: input.clientApproved, challenge: input.challenge, approach: input.approach, deliveredWork: input.deliveredWork, approvedOutcome: input.approvedOutcome || null, tags: input.tags, gallery: input.gallery };
  return { ...common, name: input.title, country: input.country || "", region: input.region || null, city: input.city || null, introduction: input.summary, contentHtml: input.contentHtml || null, primaryKeyword: input.primaryKeyword || null, coverageVerified: input.coverageVerified, serviceIds: [] };
}
export async function saveCatalogRecord(kind: CatalogKind, input: Record<string, unknown>, id?: string) {
  const model = (getPrismaClient() as unknown as Record<string, { create: (args: unknown) => Promise<Record<string, unknown>>; update: (args: unknown) => Promise<Record<string, unknown>> }>)[delegates[kind]];
  const data = dbData(kind, input);
  const record = id ? await model.update({ where: { id }, data }) : await model.create({ data });
  return normalizeCatalogRecord(kind, record);
}
export async function deleteCatalogRecord(kind: CatalogKind, id: string) {
  const model = (getPrismaClient() as unknown as Record<string, { delete: (args: unknown) => Promise<unknown> }>)[delegates[kind]];
  await model.delete({ where: { id } });
}
