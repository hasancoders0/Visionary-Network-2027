"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ImageOff, Pencil, Save, Settings } from "lucide-react";
import { ProfileReadSection } from "@/components/dashboard/profile-read-view";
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
  const [savedSettings, setSavedSettings] = useState(initial);
  const [editing, setEditing] = useState(false);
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
      setForm(payload); setSavedSettings(payload); setFiles({}); setEditing(false);
      setNotice({ kind: "success", text: "Site settings saved." }); router.refresh();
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
  function readImage(key: ImageKey, label: string) {
    return <section className="space-y-3"><h3 className="text-sm font-medium text-slate-700">{label}</h3>
      {form[key] ? <div className={`relative overflow-hidden rounded-md border border-border bg-slate-50 ${key === "faviconUrl" ? "size-20" : key === "logoUrl" ? "h-20 w-full" : "aspect-[1200/630] max-w-md"}`}>
        <Image src={form[key]} alt={label} fill unoptimized className="object-contain"/>
      </div> : <div className="flex items-center gap-2 text-sm text-slate-500"><ImageOff size={16}/> No image set</div>}
    </section>;
  }
  if (!editing) return <WorkspacePageLayout icon={<Settings size={20}/>} title="Site settings"
    description="Public branding, contact details and SEO defaults."
    headerAction={<ActionButton size="sm" icon={<Pencil size={16}/>} iconPosition="left" onClick={() => { setNotice(null); setEditing(true); }}>Edit settings</ActionButton>}
    leftPanel={<div className="space-y-6">
      <ActionFeedback notice={notice} onDismiss={dismiss}/>
      {groups.map((group, index) => <ProfileReadSection key={group.title} title={group.title} divided={index > 0}
        rows={group.fields.map(([key, label]) => ({ label, value: field(index, key).value, link: index === 1 }))}/>)}
      <section className="space-y-5 border-t border-slate-200 pt-6">
        <ProfileReadSection title="SEO defaults" rows={[{ label: "Meta title", value: form.defaultSeoTitle }, { label: "Meta description", value: form.defaultSeoDescription }]}/>
        {readImage("openGraphImageUrl", "Open Graph image")}
      </section>
      <section className="border-t border-slate-200 pt-6"><h2 className="font-heading text-base font-bold text-slate-900">Header code</h2>
        {form.headerCode ? <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-md bg-slate-100 p-4 text-xs text-slate-700">{form.headerCode}</pre> : <p className="mt-4 text-sm text-slate-500">No header code set.</p>}
      </section>
    </div>}
    rightPanel={<div className="space-y-5">
      <ProfileReadSection title="Brand identity" rows={[{ label: "Site title", value: form.siteTitle }, { label: "Tagline", value: form.tagline }]}/>
      {readImage("logoUrl", "Logo")}{readImage("faviconUrl", "Favicon")}
    </div>}/>;
  return <WorkspacePageLayout icon={<Settings size={20}/>} title="Site settings" description="Manage public branding, contact details and SEO defaults."
    headerAction={<div className="flex items-center gap-2">
      <ActionButton size="sm" variant="outline" disabled={busy} onClick={() => { setForm(savedSettings); setFiles({}); setNotice(null); setEditing(false); }}>Cancel</ActionButton>
      <ActionButton size="sm" onClick={save} loading={busy} icon={<Save size={16}/>} iconPosition="left">{busy ? "Saving…" : "Save settings"}</ActionButton>
    </div>}
    leftPanel={<div className="space-y-6"><ActionFeedback notice={notice} onDismiss={dismiss}/>{groups.map((group, index) => <section key={group.title} className="space-y-4 border-b border-slate-200 pb-6"><h2 className="font-semibold text-slate-950">{group.title}</h2><div className="grid gap-4 md:grid-cols-2">{group.fields.map(([key, label]) => {
      const { value, change } = field(index, key);
      return <label key={key} className="space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span><input value={value} placeholder={placeholders[key]} onChange={event => change(event.target.value)} className={inputClass}/></label>;
    })}</div></section>)}
    <section className="space-y-4"><h2 className="font-semibold text-slate-950">SEO defaults</h2><div className="grid items-start gap-5 md:grid-cols-2">
      {imageField("openGraphImageUrl", "Open Graph image", "1200 × 630 px", "aspect-[1200/630]")}
      <div className="space-y-4">{textField("defaultSeoTitle", "Meta title")}{textField("defaultSeoDescription", "Meta description")}</div>
    </div></section>
    <section className="space-y-3 border-t border-slate-200 pt-6">
      <h2 className="font-semibold text-slate-950">Header code</h2>
      <p className="text-sm leading-6 text-slate-600">Add trusted Google Search Console verification, Google Analytics, Tag Manager, Facebook Pixel or SEO tool head snippets. These apply to public pages.</p>
      <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Head HTML</span>
        <textarea spellCheck={false} rows={9} maxLength={30000} value={form.headerCode}
          onChange={event => setForm(prev => ({ ...prev, headerCode: event.target.value }))}
          placeholder={'<meta name="google-site-verification" content="YOUR_VERIFICATION_CODE" />'}
          className={inputClass + " resize-y font-mono text-xs leading-5"}/>
      </label>
      <p className="text-xs leading-5 text-slate-500">Supports meta, preconnect and DNS-prefetch links, and script tags. Scripts run after the public page loads. Only paste code from providers you trust.</p>
    </section></div>}
    rightPanel={<div className="space-y-5"><h2 className="font-semibold">Brand identity</h2>{textField("siteTitle", "Site title")}{textField("tagline", "Tagline")}{imageField("logoUrl", "Logo", "Wide transparent logo, e.g. 850 × 270 px", "aspect-[85/27]")}{imageField("faviconUrl", "Favicon", "Square, 512 × 512 px", "aspect-square max-w-32")}</div>}
  />;
}

