import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { billingTermsSchema, moneyPattern, validDate } from "@/features/billing/types";
import { Prisma } from "@/generated/prisma/client";
import { invoiceSnapshotSchema } from "@/features/billing/invoice-snapshot";
import { validateInvoiceItems } from "@/features/billing/invoice-items";
import { invoiceMetaSchema, validInvoiceMeta, displayInvoiceStatus } from "@/features/billing/invoice-meta";
import { checkProjectInvoice } from "@/features/billing/project-invoice-policy";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers });
const invoiceInclude = { payments: true, project: { select: { id: true, name: true, client: { select: { fullName: true, email: true } } } } } as const;
function serializeInvoice(i: Prisma.ProjectInvoiceGetPayload<{ include: typeof invoiceInclude }>) {
  const received = i.payments.reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));
  const balance = i.amount.sub(received);
  const meta = invoiceMetaSchema.safeParse(i.billingMeta);
  const status = displayInvoiceStatus(meta.success ? meta.data : null, Number(received), Number(i.amount), i.dueAt.toISOString().slice(0, 10));
  const snapshot = invoiceSnapshotSchema.safeParse(i.snapshot);
  return { id: i.id, number: i.number, projectId: i.projectId, projectName: snapshot.success ? snapshot.data.projectName : i.project?.name ?? "",
    clientName: snapshot.success ? snapshot.data.clientName : i.project?.client.fullName ?? "", clientEmail: snapshot.success ? snapshot.data.clientEmail || null : i.project?.client.email ?? null,
    description: i.description, amount: i.amount.toFixed(2), currency: i.currency, issuedAt: i.issuedAt.toISOString(),
    dueAt: i.dueAt.toISOString().slice(0, 10), received: received.toFixed(2), balance: balance.toFixed(2), status,
    payments: i.payments.map(p => ({ id: p.id, amount: p.amount.toFixed(2), receivedAt: p.receivedAt.toISOString().slice(0, 10), reference: p.reference })) };
}
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") return fail("Access denied.", 403);
  const projectId = new URL(request.url).searchParams.get("projectId");
  if (projectId && !uuid.test(projectId)) return fail("Invalid project.");
  const db = getPrismaClient();
  const scope = user.role === "ADMIN" ? {} : { client: { userId: user.id, registrationStatus: "REGISTERED" as const } };
  const project = projectId ? await db.project.findFirst({ where: { id: projectId, ...scope }, select: { id: true, name: true, budgetType: true, budgetAmount: true, currency: true, billingTerms: true, client: { select: { fullName: true, companyName: true, email: true } } } }) : null;
  if (projectId && !project) return fail("Project unavailable.", 404);
  const invoices = await db.projectInvoice.findMany({ where: projectId ? { projectId } : {}, include: invoiceInclude, orderBy: { number: "desc" }, take: projectId ? 500 : 200 });
  return NextResponse.json({ admin: user.role === "ADMIN", project: project ? { ...project, billingTerms: user.role === "ADMIN" ? project.billingTerms : null, budgetAmount: project.budgetAmount?.toFixed(2) ?? null } : null, invoices: invoices.map(serializeInvoice) }, { headers });
}
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user || user.role !== "ADMIN") return fail("Admin access required.", 403);
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return fail("Invalid request."); }
  const db = getPrismaClient();
  try {
    if (body.action === "terms") {
      if (typeof body.projectId !== "string" || !uuid.test(body.projectId)) return fail("Invalid project.");
      const terms = billingTermsSchema.safeParse(body.terms);
      if (!terms.success) return fail("Check billing terms.");
      await db.project.update({ where: { id: body.projectId }, data: { billingTerms: terms.data } });
    } else if (body.action === "invoice") {
      const items = validateInvoiceItems(body.items, body.description, body.amount);
      const projectId = body.projectId == null || body.projectId === "" ? null : body.projectId;
      if ((projectId !== null && (typeof projectId !== "string" || !uuid.test(projectId))) || !items || !validDate(body.dueAt)) return fail("Enter valid invoice items and a due date.");
      const issuedAt = body.issuedAt ?? new Date().toISOString().slice(0, 10);
      const received = body.received ?? "0.00";
      if (!validDate(issuedAt) || issuedAt > body.dueAt || typeof received !== "string" ||
          !moneyPattern.test(received) || Number(received) > Number(items.amount)) return fail("Check the issue date and received amount.");
      const project = typeof projectId === "string" ? await db.project.findUnique({ where: { id: projectId }, select: { name: true, currency: true, budgetType: true } }) : null;
      if (projectId && !project) return fail("Project unavailable.", 404);
      if (project?.budgetType === "NO_BUDGET") return fail("Internal projects with no budget cannot be invoiced.");
      const currency = typeof body.currency === "string" && ["USD", "EUR", "GBP", "BDT", "AED"].includes(body.currency) ? body.currency : project?.currency;
      if (!currency) return fail("Choose a valid invoice currency.");
      const snapshot = invoiceSnapshotSchema.safeParse(body.snapshot);
      if ((!projectId || body.snapshot != null) && !snapshot.success) return fail("Check the invoice billing details.");
      const meta = body.billingMeta == null ? null : invoiceMetaSchema.safeParse(body.billingMeta);
      if (meta && (!meta.success || !validInvoiceMeta(meta.data, Number(received), Number(items.amount), body.dueAt))) return fail("Check the payment status and receipt details.");
      if (meta?.success && snapshot.success && !snapshot.data.clientEmail && !meta.data.contactPhone) return fail("Enter a contact email or phone number.");
      if (project && snapshot.success) snapshot.data.projectName = project.name;
      const amount = new Prisma.Decimal(items.amount), dueAt = new Date(body.dueAt), description = items.description;
      const invoice = await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(734821)::text`;
        if (typeof projectId === "string") {
          const problem = await checkProjectInvoice(tx, projectId, items.amount, currency, meta?.success ? meta.data.status : undefined);
          if (problem) throw new Error("PROJECT_BILLING: " + problem);
        }
        const existing = await tx.projectInvoice.findMany({ select: { number: true }, orderBy: { number: "asc" } });
        let number = 1;
        for (const row of existing) { if (row.number === number) number++; else if (row.number > number) break; }
        const created = await tx.projectInvoice.create({ data: { number, projectId: projectId as string | null, amount, currency: currency as "USD" | "EUR" | "GBP" | "BDT" | "AED", issuedAt: new Date(issuedAt), dueAt, description, items: items.items, ...(snapshot.success ? { snapshot: snapshot.data } : {}), ...(meta?.success ? { billingMeta: meta.data } : {}) }, select: { id: true } });
        if (Number(received) > 0) {
          await tx.invoicePayment.create({ data: { invoiceId: created.id, amount: new Prisma.Decimal(received), receivedAt: new Date(issuedAt), reference: meta?.success && meta.data.transactionReference ? meta.data.transactionReference : "Initial received payment" } });
        }
        return created;
      });
      return NextResponse.json({ id: invoice.id }, { status: 201, headers });
    } else if (body.action === "payment") {
      if (typeof body.invoiceId !== "string" || !uuid.test(body.invoiceId) || typeof body.amount !== "string" || !moneyPattern.test(body.amount) || Number(body.amount) <= 0 || !validDate(body.receivedAt) || (body.reference != null && (typeof body.reference !== "string" || body.reference.length > 500))) return fail("Enter a valid payment.");
      const invoiceId = body.invoiceId, amount = new Prisma.Decimal(body.amount), receivedAt = new Date(body.receivedAt), reference = typeof body.reference === "string" ? body.reference.trim() : null;
      await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT 1 FROM "ProjectInvoice" WHERE "id" = ${invoiceId}::uuid FOR UPDATE`;
        const invoice = await tx.projectInvoice.findUnique({ where: { id: invoiceId }, include: { payments: true } });
        if (!invoice) throw new Error("Invoice unavailable.");
        const meta = invoiceMetaSchema.safeParse(invoice.billingMeta);
        if (meta.success && meta.data.status === "VOID") throw new Error("Invoice unavailable.");
        const received = invoice.payments.reduce((sum, p) => sum.add(p.amount), new Prisma.Decimal(0));
        if (received.add(amount).gt(invoice.amount)) throw new Error("Payment exceeds the outstanding balance.");
        await tx.invoicePayment.create({ data: { invoiceId, amount, receivedAt, reference } });
        if (meta.success) await tx.projectInvoice.update({ where: { id: invoiceId }, data: { billingMeta: { ...meta.data, status: received.add(amount).gte(invoice.amount) ? "PAID" : "PARTIAL" } } });
      });
    } else return fail("Unknown billing action.");
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) {
    if (error instanceof Error && ["Invoice unavailable.", "Payment exceeds the outstanding balance."].includes(error.message)) return fail(error.message, 409);
    if (error instanceof Error && error.message.startsWith("PROJECT_BILLING: ")) return fail(error.message.slice(17), 409);
    console.error("[billing]", error);
    return fail("Could not save billing data.", 503);
  }
}
