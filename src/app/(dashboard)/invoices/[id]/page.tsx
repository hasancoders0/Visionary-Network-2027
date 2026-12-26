import { notFound } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { getAuthenticatedUser } from "@/features/authentication/server-session";
import { getInvoicePdfData } from "@/features/billing/invoice-data";
import { InvoiceActions } from "@/components/billing/invoice-actions";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { getPrismaClient } from "@/lib/database/prisma";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") notFound();
  const { id } = await params;
  const invoice = await getInvoicePdfData(id);
  if (!invoice) notFound();
  const payments = await getPrismaClient().invoicePayment.findMany({ where: { invoiceId: id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 });
  const number = "INV-" + String(invoice.number).padStart(4, "0");
  const status = invoice.displayStatus ?? "Draft";
  const money = (value: string) => invoice.currency + " " + value;
  const preview = <InvoiceDocument data={{ ...invoice, companyName: invoice.companyName ?? "", clientEmail: invoice.clientEmail ?? "" }}/>;
  const summary = <div className="space-y-5">
    <div><h2 className="font-heading text-base font-bold text-slate-900">Invoice summary</h2>
      <span className={`mt-2 inline-flex rounded px-2 py-1 text-xs font-semibold ${status === "Paid" ? "bg-emerald-50 text-emerald-700" : status === "Overdue" ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-primary"}`}>{status}</span>
    </div>
    <dl className="space-y-4 border-t border-slate-200 pt-5">
      {[["Balance due", money(invoice.balance)], ["Due date", invoice.due]].map(([label, value]) =>
        <div key={label}><dt className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{label}</dt>
          <dd className="mt-1.5 break-words text-sm font-semibold text-slate-800">{value}</dd></div>)}
    </dl>
    <div className="space-y-3 border-t border-slate-200 pt-4">
      <InvoiceActions id={id} email={invoice.clientEmail} allowDelete/>
    </div>
    <section className="space-y-3 border-t border-slate-200 pt-4">
      <h2 className="font-heading text-base font-bold text-slate-900">Payment history</h2>
      {!payments.length && <p className="text-xs text-slate-500">No payments or corrections recorded.</p>}
      {payments.map(payment => <div key={payment.id} className="space-y-1 border-b border-slate-100 pb-3 text-xs">
        <div className="flex justify-between gap-2 font-semibold text-slate-800">
          <span>{payment.amount.isNegative() ? "Payment correction" : "Payment recorded"}</span>
          <span className={payment.amount.isNegative() ? "text-rose-700" : "text-emerald-700"}>{payment.amount.isNegative() ? "−" : "+"}{invoice.currency} {payment.amount.abs().toFixed(2)}</span>
        </div>
        <p className="text-slate-500">{payment.receivedAt.toISOString().slice(0, 10)}</p>
        {payment.reference && <p className="break-words text-slate-600">{payment.reference}</p>}
      </div>)}
      {payments.length === 50 && <p className="text-xs text-slate-500">Showing the latest 50 entries.</p>}
    </section>
  </div>;
  return <div className="workspace-directory-layout">
    <WorkspacePageLayout icon={<ReceiptText size={18}/>} title="Invoice details" description={number}
      leftPanel={preview} rightPanel={summary} rightPanelLabel="Invoice summary" rightPanelBreakpoint="xl"/>
  </div>;
}
