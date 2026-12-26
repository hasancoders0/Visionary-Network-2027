"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Settings } from "lucide-react";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { ActionButton } from "@/components/ui/action-button";
import { ActionFeedback, type ActionNotice } from "@/components/ui/action-feedback";
import type { SiteSettingsView } from "@/lib/site/settings";

type ImageKey = "logoUrl" | "faviconUrl" | "openGraphImageUrl";
const groups = [
  { title: "Contact information", fields: [["email", "Email"], ["phone", "Phone"], ["address", "Address"], ["whatsapp", "WhatsApp"]] },
  { title: "Social links", fields: [["facebook", "Facebook"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"], ["github", "GitHub"]] }
];
const placeholders: Record<string, string> = {
  siteTitle: "e.g. Visionary Network",
  tagline: "Describe your business in one short sentence",
  email: "e.g. hello@example.com",
  phone: "e.g. +1 555 010 2026",
  address: "e.g. City, country",
  whatsapp: "e.g. +15550102026",
  facebook: "https://www.facebook.com/yourpage",
  linkedin: "https://www.linkedin.com/company/yourcompany",
  youtube: "https://www.youtube.com/@yourchannel",
  github: "https://github.com/yourorganization",
  defaultSeoTitle: "e.g. Visionary Network | Digital Services",
  defaultSeoDescription: "Write a short description for search results"
};
function wordCount(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}
export function SiteSettingsForm({ initial }: { initial: SiteSettingsView }) {
  const [form, setForm] = useState(initial);
  const [files, setFiles] = useState<Partial<Record<ImageKey, File>>>({});
  const [notice, setNotice] = useState<ActionNotice | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  function imageChange(key: ImageKey, url: string | null, file: File | null) {
    setForm(prev => ({ ...prev, [key]: url || "" }));
    setFiles(prev => { const next = { ...prev }; if (file) next[key] = file; else delete next[key]; return next; });
  }
  function field(group: number, key: string) {
    const source = group === 0 ? form.publicContact : form.socialLinks;
    const value = (source as unknown as Record<string, string>)[key] ?? "";
    function change(next: string) {
      setForm(prev => group === 0 ? { ...prev, publicContact: { ...prev.publicContact, [key]: next } } :
        { ...prev, socialLinks: { ...prev.socialLinks, [key]: next } });
    }
    return { value, change };
  }
  async function save() {
    setBusy(true); setNotice(null);
    try {
      const payload = { ...form };
      for (const key of Object.keys(files) as ImageKey[]) {
        const body = new FormData(); body.set("image", files[key]!);
        const upload = await fetch("/api/site-settings/media", { method: "POST", body });
        const result = await upload.json();
        if (!upload.ok) throw new Error(result.error || "Image upload failed.");
        payload[key] = result.url;
      }
      const response = await fetch("/api/site-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save settings.");
      setForm(payload); setFiles({}); setNotice({ kind: "success", text: "Site settings saved." }); router.refresh();
    } catch (error) { setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not save settings." }); }
    finally { setBusy(false); }
  }
  const inputClass = "block w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm text-slate-950 focus:border-primary focus:outline-none";
  function textField(key: "siteTitle" | "tagline" | "defaultSeoTitle" | "defaultSeoDescription", label: string) {
    return <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span>{key === "defaultSeoDescription" || key === "tagline" ?
      <textarea className={inputClass} placeholder={placeholders[key]} rows={3} value={form[key]} onChange={event => setForm(prev => ({ ...prev, [key]: event.target.value }))}/> :
      <input className={inputClass} placeholder={placeholders[key]} value={form[key]} onChange={event => setForm(prev => ({ ...prev, [key]: event.target.value }))}/>}
      {(key === "defaultSeoTitle" || key === "defaultSeoDescription") && <span className="block text-right text-xs font-normal text-slate-500" aria-live="polite">{wordCount(form[key])} {wordCount(form[key]) === 1 ? "word" : "words"} · {form[key].length} characters</span>}
    </label>;
  }
  function imageField(key: ImageKey, label: string, size: string, aspectClass: string) {
    return <div className="space-y-2"><h3 className="text-sm font-medium text-slate-700">{label}</h3><ImageSourceField allowLibrary title={label} value={form[key] || null} name={label} onChange={(url, _name, file) => imageChange(key, url, file)} recommendations={[size]} aspectClass={aspectClass} compact/></div>;
  }
  return <WorkspacePageLayout icon={<Settings size={20}/>} title="Site settings" description="Manage public branding, contact details and SEO defaults."
    headerAction={<ActionButton size="sm" onClick={save} loading={busy} icon={<Save size={16}/>} iconPosition="left">{busy ? "Saving…" : "Save settings"}</ActionButton>}
    leftPanel={<div className="space-y-6"><ActionFeedback notice={notice} onDismiss={dismiss}/>{groups.map((group, index) => <section key={group.title} className="space-y-4 border-b border-slate-200 pb-6"><h2 className="font-semibold text-slate-950">{group.title}</h2><div className="grid gap-4 md:grid-cols-2">{group.fields.map(([key, label]) => {
      const { value, change } = field(index, key);
      return <label key={key} className="space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span><input value={value} placeholder={placeholders[key]} onChange={event => change(event.target.value)} className={inputClass}/></label>;
    })}</div></section>)}
    <section className="space-y-4"><h2 className="font-semibold text-slate-950">SEO defaults</h2><div className="grid items-start gap-5 md:grid-cols-2">
      {imageField("openGraphImageUrl", "Open Graph image", "1200 × 630 px", "aspect-[1200/630]")}
      <div className="space-y-4">{textField("defaultSeoTitle", "Meta title")}{textField("defaultSeoDescription", "Meta description")}</div>
    </div></section></div>}
    rightPanel={<div className="space-y-5"><h2 className="font-semibold">Brand identity</h2>{textField("siteTitle", "Site title")}{textField("tagline", "Tagline")}{imageField("logoUrl", "Logo", "Wide transparent logo, e.g. 850 × 270 px", "aspect-[85/27]")}{imageField("faviconUrl", "Favicon", "Square, 512 × 512 px", "aspect-square max-w-32")}</div>}
  />;
}

