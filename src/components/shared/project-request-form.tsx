"use client";

import { useState, type FormEvent } from "react";
import { Check, FileUp, LockKeyhole, Send } from "lucide-react";

const services = [
  "Website design & development",
  "Custom web application",
  "SEO",
  "Local SEO",
  "Digital marketing",
  "Not sure yet",
];

const inputClass = "mt-2 h-12 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";

export function ProjectRequestForm() {
  const [submitted, setSubmitted] = useState(false);
  const [service, setService] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="rounded-md border border-border bg-white p-5 shadow-xl shadow-blue-950/5 sm:p-8">
      {submitted ? (
        <div className="py-8 text-center sm:py-12">
          <span className="mx-auto flex size-14 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Check size={25} /></span>
          <h2 className="mt-5 font-heading text-2xl font-extrabold text-slate-900">Your request preview is ready.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-foreground-muted">This form is not connected to save or send requests yet. The design is ready for the project-request workflow.</p>
          <button type="button" onClick={() => setSubmitted(false)} className="mt-6 text-sm font-bold text-primary hover:text-primary-hover">Review the form again</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <div className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-full bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h2 className="font-heading text-base font-bold text-slate-900">About you</h2></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">Your name <span className="text-danger">*</span><input className={inputClass} name="name" autoComplete="name" placeholder="e.g. Alex Morgan" required /></label>
              <label className="text-xs font-bold text-slate-700">Work email <span className="text-danger">*</span><input className={inputClass} name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></label>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Company or website <span className="font-normal text-slate-400">(optional)</span><input className={inputClass} name="company" autoComplete="organization" placeholder="Your company name or website URL" /></label>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <div className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-full bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h2 className="font-heading text-base font-bold text-slate-900">What do you need?</h2></div>
            <label className="mt-4 block text-xs font-bold text-slate-700">Service area <span className="text-danger">*</span>
              <select className={inputClass} value={service} onChange={(event) => setService(event.target.value)} required>
                <option value="" disabled>Select a service</option>
                {services.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">Ideal start <span className="font-normal text-slate-400">(optional)</span>
                <select className={inputClass} name="timeline" defaultValue="">
                  <option value="">Choose a timeframe</option><option>Soon</option><option>Within 1–2 months</option><option>In 3+ months</option><option>Flexible</option>
                </select>
              </label>
              <label className="text-xs font-bold text-slate-700">Budget range <span className="font-normal text-slate-400">(optional)</span><input className={inputClass} name="budget" placeholder="Add a range or write ‘not sure’" /></label>
            </div>
            <label className="mt-4 block text-xs font-bold text-slate-700">A little about the project <span className="text-danger">*</span>
            <textarea className="mt-2 min-h-36 w-full resize-y rounded-md border border-slate-200 bg-white p-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" name="brief" placeholder="What would you like to improve or create? Who is it for? What would a good result look like?" required />
            </label>
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-slate-200 bg-slate-50 px-4 py-3.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50/40">
              <FileUp size={18} className="text-primary" />
              <span className="flex-1">Attach a helpful file <span className="font-normal text-slate-400">(optional)</span></span>
              <input className="sr-only" type="file" name="attachment" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" />
            </label>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <label className="flex items-start gap-3 text-xs leading-5 text-slate-600"><input className="mt-0.5 size-4 accent-blue-600" type="checkbox" required /><span>I agree that Visionary Network may contact me about this project request. <span className="text-danger">*</span></span></label>
            <button type="submit" className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 sm:w-auto">
              Preview request <Send size={15} />
            </button>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400"><LockKeyhole size={13} /> Preview only. No information is sent or stored yet.</p>
          </div>
        </form>
      )}
    </div>
  );
}
