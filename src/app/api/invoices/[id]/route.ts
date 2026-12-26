import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getPrismaClient } from "@/lib/database/prisma";
import { invoiceUuid } from "@/features/billing/invoice-data";
import { invoiceSnapshotSchema } from "@/features/billing/invoice-snapshot";
import { moneyPattern, validDate } from "@/features/billing/types";
import { Prisma } from "@/generated/prisma/client";
import { validateInvoiceItems } from "@/features/billing/invoice-items";
import { invoiceMetaSchema, validInvoiceMeta } from "@/features/billing/invoice-meta";
import { checkProjectInvoice } from "@/features/billing/project-invoice-policy";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const snapshot = invoiceSnapshotSchema.safeParse(body.snapshot);
  const items = validateInvoiceItems(body.items, body.description, body.amount);
  const meta = body.billingMeta == null ? null : invoiceMetaSchema.safeParse(body.billingMeta);
  if (!invoiceUuid.test(id) || !snapshot.success || !items || !validDate(body.dueAt) ||
      !validDate(body.issuedAt) || body.issuedAt > body.dueAt ||
      typeof body.received !== "string" || !moneyPattern.test(body.received) ||
      Number(body.received) > Number(items.amount) ||
      typeof body.expectedReceived !== "string" || !moneyPattern.test(body.expectedReceived) ||
      (body.currency != null && (typeof body.currency !== "string" || !["USD", "EUR", "GBP", "BDT", "AED"].includes(body.currency))) ||
      (meta && (!meta.success || !validInvoiceMeta(meta.data, Number(body.received), Number(items.amount), body.dueAt) ||
        (!snapshot.data.clientEmail && !meta.data.contactPhone)))) {
    return NextResponse.json({ error: "Check the invoice details." }, { status: 400 });
  }
  const { dueAt, issuedAt, received, expectedReceived } = body;
  try {
    await getPrismaClient().$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 FROM "ProjectInvoice" WHERE "id" = ${id}::uuid FOR UPDATE`;
      const invoice = await tx.projectInvoice.findUnique({ where: { id }, include: { payments: true } });
      if (!invoice) throw new Error("NOT_FOUND");
      const current = invoice.payments.reduce((sum, payment) => sum.add(payment.amount), new Prisma.Decimal(0));
      if (!current.eq(expectedReceived)) throw new Error("PAYMENT_CHANGED");
      if (body.currency && body.currency !== invoice.currency && invoice.payments.length) throw new Error("CURRENCY_CHANGED");
      const adjustment = new Prisma.Decimal(received).sub(current);
      if (adjustment.isNegative() && body.correctionConfirmed !== true) throw new Error("CONFIRM_CORRECTION");
      if (invoice.projectId) {
        const existingMeta = invoiceMetaSchema.safeParse(invoice.billingMeta);
        const problem = await checkProjectInvoice(tx, invoice.projectId, items.amount,
          typeof body.currency === "string" ? body.currency : invoice.currency,
          meta?.success ? meta.data.status : existingMeta.success ? existingMeta.data.status : undefined, id);
        if (problem) throw new Error("PROJECT_BILLING: " + problem);
        const project = await tx.project.findUnique({ where: { id: invoice.projectId }, select: { name: true } });
        if (project) snapshot.data.projectName = project.name;
      }
      await tx.projectInvoice.update({ where: { id }, data: { amount: items.amount, issuedAt: new Date(issuedAt), dueAt: new Date(dueAt), description: items.description, items: items.items, snapshot: snapshot.data,
        ...(typeof body.currency === "string" ? { currency: body.currency as typeof invoice.currency } : {}), ...(meta?.success ? { billingMeta: meta.data } : {}) } });
      if (!adjustment.isZero()) {
        await tx.invoicePayment.create({ data: { invoiceId: id, amount: adjustment, receivedAt: new Date(), reference: "Received amount adjustment" } });
      }
    }, { timeout: 20000, maxWait: 10000 });
    return NextResponse.json({ id });
  } catch (error) {
    console.error("[invoice update]", error);
    if (error instanceof Error && error.message.startsWith("PROJECT_BILLING: ")) return NextResponse.json({ error: error.message.slice(17) }, { status: 409 });
    return NextResponse.json({ error: error instanceof Error && error.message === "CONFIRM_CORRECTION" ? "Confirm the received payment correction before saving." : error instanceof Error && error.message === "PAYMENT_CHANGED" ? "Payments changed while you were editing. Reload the invoice and try again." : error instanceof Error && error.message === "CURRENCY_CHANGED" ? "Currency cannot change after payments have been recorded." : "Invoice unavailable or could not be saved." }, { status: 409 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  if (!invoiceUuid.test(id)) return NextResponse.json({ error: "Invalid invoice." }, { status: 400 });
  try {
    await getPrismaClient().$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(734821)::text`;
      await tx.$queryRaw`SELECT 1 FROM "ProjectInvoice" WHERE "id" = ${id}::uuid FOR UPDATE`;
      const invoice = await tx.projectInvoice.findUnique({ where: { id }, include: { _count: { select: { payments: true } } } });
      if (!invoice) throw new Error("NOT_FOUND");
      if (invoice._count.payments) throw new Error("HAS_PAYMENTS");
      await tx.projectInvoice.delete({ where: { id } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: code === "HAS_PAYMENTS" ? "Invoices with recorded payments cannot be deleted." : code === "NOT_FOUND" ? "Invoice unavailable." : "Could not delete invoice." }, { status: 409 });
  }
}
