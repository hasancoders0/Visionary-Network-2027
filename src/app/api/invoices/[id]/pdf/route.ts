import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getInvoicePdfData } from "@/features/billing/invoice-data";
import { renderInvoicePdf } from "@/features/billing/invoice-pdf";
import { getPrismaClient } from "@/lib/database/prisma";
import { invoiceUuid } from "@/features/billing/invoice-data";
export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  const { id } = await params;
  if (!user || !invoiceUuid.test(id)) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  if (user.role !== "ADMIN") {
    const shared = user.role === "CLIENT" && await getPrismaClient().projectInvoice.findFirst({
      where: { id, sharedAt: { not: null }, sharedClient: { userId: user.id, registrationStatus: "REGISTERED" } }, select: { id: true },
    });
    if (!shared) return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }
  const data = await getInvoicePdfData(id);
  if (!data) return NextResponse.json({ error: "Invoice unavailable." }, { status: 404 });
  const pdf = await renderInvoicePdf(data);
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="INV-${String(data.number).padStart(4, "0")}.pdf"`, "Cache-Control": "private, no-store" } });
}
