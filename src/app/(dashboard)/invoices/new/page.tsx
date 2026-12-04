import Link from "next/link";
import { ArrowLeft, WalletCards } from "lucide-react";

export const metadata = { title: "Invoices" };

export default function InvoiceSetupPage() {
  return <div className="mx-auto max-w-3xl space-y-5">
    <Link href="/invoices" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14}/>Back to invoices</Link>
    <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
      <span className="flex size-11 items-center justify-center rounded-md bg-blue-50 text-primary"><WalletCards size={20}/></span>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-primary">Billing workspace</p>
      <h2 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">Invoice creation is coming later</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">The invoice form is paused for now. We can build it when you are ready to work through billing and payment details.</p>
    </section>
  </div>;
}
