"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, LockKeyhole, Mail, MessageCircle, Save, UserRound } from "lucide-react";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { DEMO_SESSION_KEY } from "@/features/authentication/demo-accounts";
import { loadTeamMembers, makeImagePersistent, saveTeamMembers, type TeamMemberRecord } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const readonlyClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-500 outline-none";
const labelClass = "text-xs font-semibold text-slate-700";

type CurrentUser = { name: string; label: string; jobTitle: string; role: string; email: string; personalEmail?: string; canManageSite: boolean };

export function MyProfileEditor() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [member, setMember] = useState<TeamMemberRecord | null>(null);
  const [name, setName] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [followUpChannel, setFollowUpChannel] = useState<"email" | "whatsapp">("email");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!stored) { setLoading(false); return; }
    try {
      const parsedUser = JSON.parse(stored) as CurrentUser;
      const currentUser = { ...parsedUser, email: parsedUser.email ?? "" };
      const currentMember = loadTeamMembers().find((entry) => entry.email.toLowerCase() === currentUser.email.toLowerCase()) ?? null;
      setUser(currentUser);
      setMember(currentMember);
      setName(currentMember?.name ?? currentUser.name);
      setPersonalEmail(currentMember?.personalEmail ?? currentUser.personalEmail ?? "");
      setImage(currentMember?.image ?? null);
      setImageName(currentMember?.image ? "Current profile photo" : "");
      setPhone(currentMember?.phone ?? "");
      setLocation(currentMember?.location ?? "");
      setBio(currentMember?.bio ?? "");
      setWebsite(currentMember?.website ?? "");
      const savedProfile = window.localStorage.getItem(`visionary-profile-${currentUser.email.toLowerCase()}`);
      const profilePreferences = savedProfile ? JSON.parse(savedProfile) as { followUpChannel?: "email" | "whatsapp"; whatsappLink?: string } : {};
      setFollowUpChannel(currentMember?.followUpChannel ?? profilePreferences.followUpChannel ?? "email");
      setWhatsappLink(currentMember?.whatsappLink ?? profilePreferences.whatsappLink ?? "");
    } catch {
      setUser(null);
    }
    setLoading(false);
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaveError("");
    try {
      const cleanedWhatsappLink = whatsappLink.trim();
      if (cleanedWhatsappLink) {
        let parsedLink: URL;
        try {
          parsedLink = new URL(cleanedWhatsappLink);
        } catch {
          setSaveError("Enter a valid WhatsApp link, such as https://wa.me/15551234567.");
          return;
        }
        if (parsedLink.protocol !== "https:" || !/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/i.test(parsedLink.hostname)) {
          setSaveError("Enter a valid WhatsApp link, such as https://wa.me/15551234567.");
          return;
        }
      }
      const persistentImage = await makeImagePersistent(image);
      if (member) {
        const members = loadTeamMembers().map((entry) => entry.id === member.id ? { ...entry, name: name.trim(), personalEmail: personalEmail.trim().toLowerCase(), image: persistentImage, phone: phone.trim(), location: location.trim(), bio: bio.trim(), website: website.trim(), followUpChannel, whatsappLink: cleanedWhatsappLink, profileComplete: true } : entry);
        saveTeamMembers(members);
        setMember(members.find((entry) => entry.id === member.id) ?? null);
      } else {
        window.localStorage.setItem(`visionary-profile-${user.email.toLowerCase()}`, JSON.stringify({ name: name.trim(), personalEmail: personalEmail.trim().toLowerCase(), image: persistentImage, phone, location, bio, website, followUpChannel, whatsappLink: cleanedWhatsappLink }));
      }
      const updatedUser = { ...user, name: name.trim(), personalEmail: personalEmail.trim().toLowerCase() };
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
      setImage(persistentImage ?? null);
      setImageName(persistentImage ? "Current profile photo" : "");
      setSaved(true);
      window.dispatchEvent(new Event("visionary-profile-updated"));
    } catch {
      setSaved(false);
      setSaveError("The profile could not be saved in this browser preview. Use a profile image smaller than 1 MB and try again.");
    }
  }

  if (loading) return <div className="rounded-md border border-border bg-white p-8 text-sm text-slate-500">Loading profile…</div>;
  if (!user) return <div className="rounded-md border border-border bg-white p-8"><p className="text-sm font-semibold text-slate-800">Your profile could not be loaded.</p><p className="mt-1 text-xs text-slate-500">Sign in again and reopen your profile.</p></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={22} /></span><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Account settings</p><h2 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">My profile</h2></div></div><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Update your personal information and public introduction. Your business email, workspace role, and title are managed by an administrator.</p></section>

      <form onSubmit={saveProfile} className="space-y-5">
        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h3 className="font-heading text-base font-bold text-slate-900">Personal information</h3></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input required value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} className={inputClass} /></label><label className={labelClass}>Personal email<input type="email" value={personalEmail} onChange={(event) => { setPersonalEmail(event.target.value); setSaved(false); }} className={inputClass} placeholder="name@example.com" /></label><label className={labelClass}>Phone number<input type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setSaved(false); }} className={inputClass} placeholder="Optional contact number" /></label><label className={labelClass}>Location<input value={location} onChange={(event) => { setLocation(event.target.value); setSaved(false); }} className={inputClass} placeholder="City, country" /></label><label className={labelClass}>Portfolio or LinkedIn URL<input type="url" value={website} onChange={(event) => { setWebsite(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://…" /></label></div><label className={`mt-4 block ${labelClass}`}>Short introduction<textarea value={bio} onChange={(event) => { setBio(event.target.value); setSaved(false); }} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Share a short professional introduction for your team profile." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{bio.length}/500</span></label></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h3 className="font-heading text-base font-bold text-slate-900">Profile image</h3></div><div className="mt-5 max-w-3xl"><ImageSourceField title="Profile photo" value={image} name={imageName} onChange={(url, selectedName) => { setImage(url); setImageName(selectedName); setSaved(false); }} recommendations={["Portrait: 800 × 1000 px (4:5)", "Keep your face centered in the frame."]} aspectClass="aspect-[4/5]" /></div></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">03</span><h3 className="font-heading text-base font-bold text-slate-900">Follow-up preferences</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Choose where you prefer to receive task, project, and opportunity follow-ups.</p><fieldset className="mt-5"><legend className={labelClass}>Follow up with</legend><div className="mt-2 inline-flex rounded-md border border-slate-200 bg-slate-50 p-1"><button type="button" aria-pressed={followUpChannel === "email"} onClick={() => { setFollowUpChannel("email"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "email" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><Mail size={15} />Email</button><button type="button" aria-pressed={followUpChannel === "whatsapp"} onClick={() => { setFollowUpChannel("whatsapp"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "whatsapp" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><MessageCircle size={15} />WhatsApp</button></div></fieldset><label className={`mt-5 block max-w-2xl ${labelClass}`}>WhatsApp link <span className="font-normal text-slate-400">(optional)</span><input type="url" value={whatsappLink} onChange={(event) => { setWhatsappLink(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://wa.me/15551234567"/><span className="mt-1.5 block text-[11px] font-normal leading-5 text-slate-500">Add your WhatsApp click-to-chat link with your country code. If WhatsApp is selected, this link will be used for follow-ups.</span></label><p className="mt-4 rounded-md bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-600">Automated reminders will become available after the company WhatsApp account and scheduled messaging are connected.</p></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">04</span><h3 className="font-heading text-base font-bold text-slate-900">Work identity</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">These details are set by the workspace administrator and cannot be changed here.</p><div className="mt-4 grid gap-4 sm:grid-cols-3"><label className={labelClass}>Business email<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.email} className={readonlyClass + " pr-9"} /></span></label><label className={labelClass}>Workspace role<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.label} className={readonlyClass + " pr-9"} /></span></label><label className={labelClass}>Title<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.jobTitle} className={readonlyClass + " pr-9"} /></span></label></div></section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><p aria-live="polite" className={`text-xs font-medium ${saveError ? "text-rose-700" : "text-emerald-700"}`}>{saveError || (saved && <><Check size={14} className="mr-1 inline" />Profile saved in this browser preview.</>)}</p><button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-bold text-white transition hover:bg-primary-hover"><Save size={15} />Save profile</button></div>
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Profile updates are saved in this browser preview only. Your public profile will appear only after an administrator approves it in Team Profiles.</p>
      </form>
    </div>
  );
}
