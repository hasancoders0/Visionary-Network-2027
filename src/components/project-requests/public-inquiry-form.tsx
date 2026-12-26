"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useState, type FormEvent } from "react";
import { Check, Mail, MessageCircle, Send } from "lucide-react";
import { type InquiryContactMethod, type InquiryKind, type PackageDetails } from "@/features/project-requests/request-preview-store";
import { type PackageKey } from "@/features/project-requests/inquiry-package";

const inputClass = "mt-2 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-sm font-bold text-slate-700";

type PublicInquiryFormProps = { initialKind?: InquiryKind; initialItem?: string; initialSlug?: string; selectedPackage?: PackageDetails };

export function PublicInquiryForm({ initialKind = "other", initialItem = "", initialSlug = "", selectedPackage }: PublicInquiryFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [contactMethod, setContactMethod] = useState<InquiryContactMethod>("email");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    setError("");
    setSubmitting(true);
    try {
      const response = await dashboardFetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          kind: initialItem ? initialKind : values.get("interest") === "Products and tools" ? "product" : values.get("interest") && values.get("interest") !== "Something else" ? "service" : "other",
          itemName: initialItem.trim() || String(values.get("interest") || "Project enquiry"),
          company: values.get("company") || "",
          website_url: values.get("website_url") || "",
          slug: initialSlug,
          packageKey: selectedPackage?.key as PackageKey | undefined,
          brief: values.get("brief"),
          contactMethod,
          whatsappNumber: values.get("whatsappNumber") || "",
          consent: values.get("consent") === "on",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your enquiry.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) return (
    <div role="status" className="rounded-md border border-border bg-white p-8 text-center sm:p-12">
      <span className="mx-auto flex size-14 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Check size={25} /></span>
      <h2 className="mt-5 font-heading text-2xl font-extrabold text-slate-900">Your enquiry was received.</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-foreground-muted">Our team will review your message and follow up by {contactMethod === "email" ? "email" : "WhatsApp"}.</p>
      <button type="button" onClick={() => setSubmitted(false)} className="mt-6 text-sm font-bold text-primary hover:text-primary-hover">Submit another enquiry</button>
    </div>
  );

  return (
    <div className="rounded-md border border-border bg-white p-5 sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <h2 className="font-heading text-xl font-bold text-slate-900">Your project enquiry</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">Tell us about your goal and choose how we should follow up.</p>
        </div>
        {initialItem && <div className="rounded-md border border-blue-100 bg-blue-50/60 px-4 py-3"><p className="text-xs font-semibold text-primary">Interested in</p><p className="mt-1 text-sm font-bold text-slate-900">{initialItem}</p>{selectedPackage && <p className="mt-1 text-sm text-slate-600">{selectedPackage.name} · {selectedPackage.key} package</p>}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Your name<input className={`${inputClass} h-12`} name="name" minLength={2} maxLength={120} autoComplete="name" placeholder="Your full name" required /></label>
          <label className={labelClass}>Email address<input className={`${inputClass} h-12`} name="email" maxLength={254} type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        </div>
        {!initialItem && <label className={`block ${labelClass}`}>Area of interest <span className="font-normal text-slate-500">(optional)</span>
          <select name="interest" defaultValue="" className={`${inputClass} h-12`}>
            <option value="">Select an area, if known</option>
            <option>Website development</option><option>Custom web applications</option>
            <option>SEO and local SEO</option><option>Digital marketing</option>
            <option>Products and tools</option><option>Something else</option>
          </select>
        </label>}
        <label className={`block ${labelClass}`}>Company name <span className="font-normal text-slate-500">(optional)</span>
          <input name="company" maxLength={200} autoComplete="organization" className={`${inputClass} h-12`} placeholder="Your company or organization"/>
        </label>
        <div aria-hidden="true" className="hidden"><label>Leave this field empty<input name="website_url" tabIndex={-1} autoComplete="off"/></label></div>
        <label className={`block ${labelClass}`}>What do you need help with?
          <textarea name="brief" minLength={10} maxLength={5000} required rows={4} className={`${inputClass} resize-y py-3 leading-6`} placeholder="Briefly describe your project or goal." />
        </label>
        <fieldset>
          <legend className={labelClass}>Preferred contact method</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {([{ value: "email", title: "Email", icon: Mail }, { value: "whatsapp", title: "WhatsApp", icon: MessageCircle }] as const).map(({ value, title, icon: Icon }) => (
              <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-md border p-3.5 ${contactMethod === value ? "border-blue-300 bg-blue-50/60" : "border-slate-200"}`}>
                <input type="radio" name="contactMethod" value={value} checked={contactMethod === value} onChange={() => setContactMethod(value)} className="size-4 accent-blue-600"/>
                <Icon size={18} className="text-primary"/><span className="text-sm font-semibold text-slate-700">{title}</span>
              </label>
            ))}
          </div>
          {contactMethod === "whatsapp" && <label className={`mt-4 block ${labelClass}`}>WhatsApp number
            <input name="whatsappNumber" type="tel" autoComplete="tel" required maxLength={32} className={`${inputClass} h-12`} placeholder="+880 1XXX XXXXXX"/>
            <span className="mt-1.5 block text-xs font-normal text-slate-500">Include your country code.</span>
          </label>}
        </fieldset>
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-600">
          <input className="mt-0.5 size-4 shrink-0 accent-blue-600" type="checkbox" name="consent" required />
          <span>I agree that Visionary Network may contact me about this enquiry via {contactMethod === "email" ? "email" : "WhatsApp"}.</span>
        </label>
        {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}
        <button type="submit" disabled={submitting} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60 sm:w-auto">
          {submitting ? "Sending…" : "Send enquiry"} <Send size={15}/>
        </button>
      </form>
    </div>
  );
}
