"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Save, UserRound } from "lucide-react";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { AccountRecovery } from "@/components/authentication/account-recovery";
import { ProfilePageSkeleton } from "@/components/dashboard/profile-page-skeleton";
import { ProfileReadPhoto, ProfileReadSection } from "@/components/dashboard/profile-read-view";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";

type Preferences = { image: string; skills: string; links: string[]; followUpChannel: "email" | "whatsapp"; whatsappLink: string };
type Profile = { profilePreferences?: Preferences | null; fullName: string; phone: string | null; location: string | null; email: string | null; companyName: string | null };
const defaults: Preferences = { image: "", skills: "", links: ["", "", "", ""], followUpChannel: "email", whatsappLink: "" };
const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-primary disabled:bg-slate-50";
export function MyClientProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [original, setOriginal] = useState<Profile | null>(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => { void dashboardFetch("/api/client-profile", { cache: "no-store" }).then(async r => {
    if (!r.ok) throw new Error(); const data = await r.json() as { profile: Profile | null };
    setProfile(data.profile); setOriginal(data.profile); if (!data.profile) setNotice("Profile unavailable.");
  }).catch(() => setNotice("Could not load profile.")); }, []);
  async function save(e: FormEvent) {
    e.preventDefault(); if (!profile) return; setSaving(true); setNotice("");
    try {
      const response = await dashboardFetch("/api/client-profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: profile.fullName, phone: profile.phone, location: profile.location, profilePreferences: profile.profilePreferences ?? defaults }) });
      if (!response.ok) throw new Error(); setOriginal(profile); setEditing(false); setNotice("Profile saved.");
    } catch { setNotice("Could not save profile."); } finally { setSaving(false); }
  }
  const prefs = profile?.profilePreferences ?? defaults;
  function updatePrefs(patch: Partial<Preferences>) {
    if (profile) setProfile({ ...profile, profilePreferences: { ...prefs, ...patch } });
  }
  function changeImage(url: string | null, _name: string, file: File | null) {
    if (file) {
      if (file.size > 1024 * 1024) { setNotice("Choose an image under 1 MB."); return; }
      const reader = new FileReader();
      reader.onload = () => updatePrefs({ image: String(reader.result) });
      reader.readAsDataURL(file);
    } else updatePrefs({ image: url ?? "" });
  }
  if (!profile && !notice) return <ProfilePageSkeleton/>;
  return <form className="workspace-directory-layout" onSubmit={save}>
    <WorkspacePageLayout icon={<UserRound size={20}/>} title="My profile" description="Manage your personal and account details."
      headerAction={profile && (editing ? <div className="flex gap-2">
        <button type="button" onClick={() => { setProfile(original); setEditing(false); setNotice(""); }} className="h-10 rounded-md border border-slate-200 px-4 text-sm font-semibold">Cancel</button>
        <button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Save size={15}/>{saving ? "Saving…" : "Save profile"}</button>
      </div> : <button type="button" onClick={() => { setEditing(true); setNotice(""); }} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Pencil size={15}/>Edit profile</button>)}
      leftPanel={profile && !editing ? <div className="space-y-6">
        <ProfileReadSection title="Personal information" rows={[
          { label: "Full name", value: profile.fullName }, { label: "Phone number", value: profile.phone }, { label: "Location", value: profile.location }
        ]}/>
        <ProfileReadSection divided title="Account details" rows={[{ label: "Account email", value: profile.email }, { label: "Company", value: profile.companyName }]}/>
      </div> : profile ? <div className="space-y-6"><section>
        <h2 className="font-heading text-base font-bold text-slate-900">Personal information</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {(["fullName", "phone", "location"] as const).map((key, i) => <label key={key} className="text-xs font-semibold text-slate-700">{["Full name", "Phone number", "Location"][i]}
            <input required={key === "fullName"} disabled={!editing} value={profile[key] ?? ""} onChange={e => setProfile({ ...profile, [key]: e.target.value })} className={inputClass}/>
          </label>)}
        </div>
      </section>
      <details className="border-t border-slate-200 pt-5"><summary className="cursor-pointer text-sm font-semibold">Account details</summary>
        <p className="mt-3 text-sm text-slate-500">{profile.email || "—"} · {profile.companyName || "—"}</p>
      </details></div> : <p role="status" className="text-sm text-slate-500">{notice || "Loading profile…"}</p>}
      rightPanel={<div className="space-y-6">
        {!editing ? <>
          <ProfileReadPhoto image={prefs.image}/>
          <ProfileReadSection divided title="Follow-up preferences" rows={[
            { label: "Follow up with", value: prefs.followUpChannel === "email" ? "Email" : "WhatsApp" },
            ...(prefs.followUpChannel === "whatsapp" && prefs.whatsappLink ? [{ label: "WhatsApp link", value: prefs.whatsappLink, link: true }] : [])
          ]}/>
        </> : <>
        <section>
          <h2 className="font-heading text-base font-bold text-slate-900">Profile image</h2>
          <fieldset disabled={!editing} className="mt-4"><ImageSourceField title="Profile photo" value={prefs.image || null} name="Profile photo" onChange={changeImage} recommendations={["800 × 800 px (1:1)"]} compact aspectClass="aspect-square"/></fieldset>
        </section>
        <section className="border-t border-slate-200 pt-6">
          <h2 className="font-heading text-base font-bold text-slate-900">Follow-up preferences</h2>
          <fieldset disabled={!editing} className="mt-4 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">Follow up with
              <select value={prefs.followUpChannel} onChange={e => updatePrefs({ followUpChannel: e.target.value as Preferences["followUpChannel"] })} className={inputClass}>
                <option value="email">Email</option><option value="whatsapp">WhatsApp</option>
              </select>
            </label>
            {prefs.followUpChannel === "whatsapp" && <label className="block text-xs font-semibold text-slate-700">WhatsApp link
              <input type="url" value={prefs.whatsappLink} onChange={e => updatePrefs({ whatsappLink: e.target.value })} className={inputClass} placeholder="https://wa.me/…"/>
            </label>}
          </fieldset>
        </section>
        </>}
        <div className="border-t border-slate-200 pt-6"><AccountRecovery/></div>
        {profile && notice && <p role="status" className="text-sm text-slate-600">{notice}</p>}
      </div>}
    />
  </form>;
}
