import { notFound } from "next/navigation";
import { Download, ReceiptText } from "lucide-react";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getInvoicePdfData, invoiceUuid } from "@/features/billing/invoice-data";
import { getPrismaClient } from "@/lib/database/prisma";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { InvoiceDocument } from "@/components/billing/invoice-document";

export default async function SharedInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  const { id } = await params;
  if (user?.role !== "CLIENT" || !invoiceUuid.test(id)) notFound();
  const access = await getPrismaClient().projectInvoice.findFirst({
    where: { id, sharedAt: { not: null }, sharedClient: { userId: user.id, registrationStatus: "REGISTERED" } }, select: { id: true },
  });
  if (!access) notFound();
  const invoice = await getInvoicePdfData(id);
  if (!invoice) notFound();
  const summary = <div className="space-y-5">
    <div><h2 className="font-heading text-base font-bold text-slate-900">Invoice summary</h2>
      <span className="mt-2 inline-flex rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-primary">{invoice.displayStatus}</span></div>
    <dl className="space-y-4 border-t border-slate-200 pt-5">
      {[["Balance due", `${invoice.currency} ${invoice.balance}`], ["Due date", invoice.due]].map(([label, value]) =>
        <div key={label}><dt className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">{value}</dd></div>)}
    </dl>
    <div className="border-t border-slate-200 pt-4"><a href={`/api/invoices/${id}/pdf`} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white"><Download size={15}/>Download PDF</a></div>
  </div>;
  return <WorkspacePageLayout icon={<ReceiptText size={18}/>} title="Invoice details" description={"INV-" + String(invoice.number).padStart(4, "0")}
    leftPanel={<InvoiceDocument data={{ ...invoice, companyName: invoice.companyName ?? "", clientEmail: invoice.clientEmail ?? "" }}/>}
    rightPanel={summary} rightPanelLabel="Invoice summary" rightPanelBreakpoint="xl"/>;
}
