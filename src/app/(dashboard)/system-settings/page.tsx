import { Settings } from "lucide-react";

export default function SystemSettingsPage() {
  return <section className="mx-auto max-w-3xl rounded-md border border-border bg-white p-6 shadow-sm sm:p-8">
    <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary"><Settings size={20} /></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">System</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">System Settings</h1><p className="mt-1 text-sm leading-5 text-slate-500">System-wide configuration will be available here.</p></div></div>
    <div className="mt-8 rounded-md border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center"><p className="text-sm font-bold text-slate-800">Coming soon</p><p className="mt-2 text-xs text-slate-500">No system settings are editable yet.</p></div>
  </section>;
}
