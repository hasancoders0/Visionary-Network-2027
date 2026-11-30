"use client";

import { useState, type FormEvent } from "react";
import { Check, Mail, MessageCircle, Send } from "lucide-react";
import { loadInquiries, saveInquiries, type InquiryContactMethod, type InquiryKind, type InquiryRecord } from "@/features/project-requests/request-preview-store";

const inputClass = "mt-2 h-12 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-bold text-slate-700";

type PublicInquiryFormProps = { initialKind?: InquiryKind; initialItem?: string; initialSlug?: string };

export function PublicInquiryForm({ initialKind = "other", initialItem = "", initialSlug = "" }: PublicInquiryFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [kind, setKind] = useState<InquiryKind>(initialKind);
  const [itemName, setItemName] = useState(initialItem);
  const [contactMethod, setContactMethod] = useState<InquiryContactMethod>("email");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const record: InquiryRecord = {
      id: `inquiry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      name: String(values.get("name") ?? "").trim(),
      email: String(values.get("email") ?? "").trim().toLowerCase(),
      company: String(values.get("company") ?? "").trim(),
      kind,
      itemName: itemName.trim(),
      slug: initialSlug,
      timeline: String(values.get("timeline") ?? ""),
      budget: String(values.get("budget") ?? "").trim(),
      brief: String(values.get("brief") ?? "").trim(),
      contactMethod,
      whatsappNumber: String(values.get("whatsappNumber") ?? "").trim(),
      status: "New",
    };
    try {
      saveInquiries([record, ...loadInquiries()]);
      setSubmitted(true);
    } catch {
      setError("We could not save this request in the current browser. Please try again.");
    }
  }

  if (submitted) return (
    <div className="rounded-md border border-border bg-white p-8 text-center shadow-xl shadow-blue-950/5 sm:p-12">
      <span className="mx-auto flex size-14 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Check size={25} /></span>
      <h2 className="mt-5 font-heading text-2xl font-extrabold text-slate-900">Your request is saved.</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-foreground-muted">Your enquiry is available in Project Requests in this browser preview. The team can review your brief and follow up using your preferred contact method.</p>
      <button type="button" onClick={() => setSubmitted(false)} className="mt-6 text-sm font-bold text-primary hover:text-primary-hover">Submit another enquiry</button>
    </div>
  );

  return (
    <div className="rounded-md border border-border bg-white p-5 shadow-xl shadow-blue-950/5 sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <section>
          <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h2 className="font-heading text-base font-bold text-slate-900">Your details</h2></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name <span className="text-rose-500">*</span><input className={inputClass} name="name" autoComplete="name" placeholder="Alex Morgan" required /></label>
            <label className={labelClass}>Work email <span className="text-rose-500">*</span><input className={inputClass} name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></label>
            <label className={`${labelClass} sm:col-span-2`}>Company or website <span className="font-normal text-slate-400">(optional)</span><input className={inputClass} name="company" autoComplete="organization" placeholder="Your company name or website URL" /></label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-6">
          <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h2 className="font-heading text-base font-bold text-slate-900">What are you interested in?</h2></div>
          {initialItem && <div className="mt-4 rounded-md border border-blue-100 bg-blue-50/60 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-primary">Selected from the {initialKind} page</p><p className="mt-1 text-sm font-bold text-slate-900">{initialItem}</p></div>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Request type <span className="text-rose-500">*</span><select value={kind} onChange={(event) => setKind(event.target.value as InquiryKind)} className={inputClass}><option value="service">Service</option><option value="product">Product</option><option value="other">Not sure yet</option></select></label>
            <label className={labelClass}>Service or product <span className="text-rose-500">*</span><input required value={itemName} onChange={(event) => setItemName(event.target.value)} className={inputClass} placeholder="What would you like to discuss?" /></label>
            <label className={labelClass}>Ideal start <span className="font-normal text-slate-400">(optional)</span><select name="timeline" defaultValue="" className={inputClass}><option value="">Choose a timeframe</option><option>Soon</option><option>Within 1–2 months</option><option>In 3+ months</option><option>Flexible</option></select></label>
            <label className={labelClass}>Budget range <span className="font-normal text-slate-400">(optional)</span><input name="budget" className={inputClass} placeholder="Add a range or write ‘not sure’" /></label>
          </div>
          <label className={`mt-4 block ${labelClass}`}>Tell us a little more <span className="text-rose-500">*</span><textarea name="brief" required rows={5} maxLength={5000} className="mt-2 w-full resize-y rounded-md border border-slate-200 bg-white p-3.5 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="What are you looking to achieve? Share any useful requirements or questions." /></label>
        </section>

        <section className="border-t border-slate-100 pt-6">
          <div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">03</span><h2 className="font-heading text-base font-bold text-slate-900">How should we follow up?</h2></div>
          <fieldset className="mt-4"><legend className={labelClass}>Preferred contact method</legend><div className="mt-2 grid gap-3 sm:grid-cols-2">
            {([{ value: "email", title: "Email", detail: "Reply to your work email", icon: Mail }, { value: "whatsapp", title: "WhatsApp", detail: "Continue the conversation on WhatsApp", icon: MessageCircle }] as const).map((method) => { const Icon = method.icon; return <label key={method.value} className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 transition ${contactMethod === method.value ? "border-blue-300 bg-blue-50/60 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"}`}><input type="radio" name="contactMethod" value={method.value} checked={contactMethod === method.value} onChange={() => setContactMethod(method.value)} className="size-4 accent-blue-600"/><span className="flex size-9 items-center justify-center rounded-md bg-white text-primary"><Icon size={17}/></span><span><span className="block text-xs font-bold text-slate-800">{method.title}</span><span className="mt-0.5 block text-[11px] text-slate-500">{method.detail}</span></span></label>; })}
          </div></fieldset>
          {contactMethod === "whatsapp" && <label className={`mt-4 block max-w-md ${labelClass}`}>WhatsApp number <span className="text-rose-500">*</span><input required type="tel" name="whatsappNumber" autoComplete="tel" className={inputClass} placeholder="Include your country code, e.g. +1 555 123 4567"/><span className="mt-1.5 block text-[11px] font-normal leading-5 text-slate-500">We’ll use this number only to discuss your enquiry. Please include the country code.</span></label>}
        </section>

        <div className="border-t border-slate-100 pt-5">
          <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600"><input className="mt-0.5 size-4 accent-blue-600" type="checkbox" name="consent" required/><span>I agree that Visionary Network may contact me about this enquiry. <span className="text-rose-500">*</span></span></label>
          {error && <p role="alert" className="mt-3 text-xs font-medium text-rose-700">{error}</p>}
          <button type="submit" className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 sm:w-auto">Send enquiry <Send size={15}/></button>
          <p className="mt-3 text-[11px] leading-5 text-slate-400">No payment is required to send an enquiry. This preview saves the request in the current browser only; it does not send email or WhatsApp messages.</p>
        </div>
      </form>
    </div>
  );
}
