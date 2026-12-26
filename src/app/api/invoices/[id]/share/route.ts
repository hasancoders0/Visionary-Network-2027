import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { invoiceUuid } from "@/features/billing/invoice-data";
import { invoiceMetaSchema, emptyInvoiceMeta } from "@/features/billing/invoice-meta";
import { getPrismaClient } from "@/lib/database/prisma";

type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Context) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  if (!invoiceUuid.test(id)) return NextResponse.json({ error: "Invalid invoice." }, { status: 400 });
  const db = getPrismaClient();
  const invoice = await db.projectInvoice.findUnique({ where: { id }, select: { project: { select: { clientId: true } }, sharedClientId: true } });
  if (!invoice) return NextResponse.json({ error: "Invoice unavailable." }, { status: 404 });
  const clients = await db.clientProfile.findMany({
    where: { registrationStatus: "REGISTERED", user: { is: { role: "CLIENT", status: "ACTIVE", invitationStatus: "ACCEPTED" } } },
    select: { id: true, fullName: true, companyName: true, email: true, user: { select: { email: true } } }, orderBy: { fullName: "asc" },
  });
  const preferred = invoice.sharedClientId ?? invoice.project?.clientId;
  return NextResponse.json({ clients, selectedClientId: clients.some(c => c.id === preferred) ? preferred : "" }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request, { params }: Context) {
  if ((await getAuthenticatedUser(request))?.role !== "ADMIN") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  const body = z.object({ clientId: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!invoiceUuid.test(id) || !body.success) return NextResponse.json({ error: "Select a registered client." }, { status: 400 });
  const db = getPrismaClient();
  const client = await db.clientProfile.findFirst({ where: { id: body.data.clientId, registrationStatus: "REGISTERED",
    user: { is: { role: "CLIENT", status: "ACTIVE", invitationStatus: "ACCEPTED" } } }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Registered client unavailable." }, { status: 404 });
  try {
    await db.$transaction(async tx => {
      const invoice = await tx.projectInvoice.findUnique({ where: { id }, select: { billingMeta: true } });
      if (!invoice) throw new Error("NOT_FOUND");
      const parsed = invoiceMetaSchema.safeParse(invoice.billingMeta);
      const meta = parsed.success ? parsed.data : emptyInvoiceMeta;
      if (meta.status === "VOID") throw new Error("VOID");
      await tx.projectInvoice.update({ where: { id }, data: { sharedClientId: client.id, sharedAt: new Date(),
        billingMeta: { ...meta, status: meta.status === "DRAFT" ? "SENT" : meta.status } } });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.message === "VOID" ? "Void invoices cannot be shared." : "Invoice could not be shared." }, { status: 409 });
  }
}
