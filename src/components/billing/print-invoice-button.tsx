"use client";
export function PrintInvoiceButton() {
  return <button onClick={() => window.print()} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-white">Print / Save PDF</button>;
}
