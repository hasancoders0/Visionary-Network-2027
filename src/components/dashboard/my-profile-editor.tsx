"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Eye, KeyRound, LockKeyhole, Mail, MessageCircle, Pencil, Save, UserRound } from "lucide-react";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { DEMO_SESSION_KEY } from "@/features/authentication/demo-accounts";
import { loadTeamMembers, makeImagePersistent, saveTeamMembers, type EmploymentType, type TeamMemberRecord, type TeamMemberSocialLinks } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const readonlyClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-500 outline-none";
const labelClass = "text-xs font-semibold text-slate-700";

type CurrentUser = { name: string; label: string; jobTitle: string; role: string; email: string; personalEmail?: string; employmentType?: EmploymentType; canManageSite: boolean };
type ProfileValues = { name: string; personalEmail: string; image: string | null; imageName: string; phone: string; location: string; bio: string; skills: string; website: string; linkedin: string; facebook: string; github: string; followUpChannel: "email" | "whatsapp"; whatsappLink: string };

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
  const [skills, setSkills] = useState("");
  const [website, setWebsite] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [facebook, setFacebook] = useState("");
  const [github, setGithub] = useState("");
  const [followUpChannel, setFollowUpChannel] = useState<"email" | "whatsapp">("email");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const savedValues = useRef<ProfileValues | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!stored) { setLoading(false); return; }
    try {
      const parsedUser = JSON.parse(stored) as CurrentUser;
      const currentUser = { ...parsedUser, email: parsedUser.email ?? "" };
      const currentMember = loadTeamMembers().find((entry) => !entry.removedAt && entry.email.toLowerCase() === currentUser.email.toLowerCase()) ?? null;
      const savedProfile = window.localStorage.getItem(`visionary-profile-${currentUser.email.toLowerCase()}`);
      const profilePreferences = savedProfile ? JSON.parse(savedProfile) as { name?: string; personalEmail?: string; image?: string | null; phone?: string; location?: string; bio?: string; followUpChannel?: "email" | "whatsapp"; whatsappLink?: string; website?: string; skills?: string[]; socialLinks?: TeamMemberSocialLinks } : {};
      setUser({ ...currentUser, employmentType: currentMember?.employmentType ?? currentUser.employmentType ?? (currentMember?.role === "Admin" ? undefined : "Full-time") });
      setMember(currentMember);
      const values: ProfileValues = {
        name: currentMember?.name ?? profilePreferences.name ?? currentUser.name,
        personalEmail: currentMember?.personalEmail ?? profilePreferences.personalEmail ?? currentUser.personalEmail ?? "",
        image: currentMember?.image ?? profilePreferences.image ?? null,
        imageName: currentMember?.image || profilePreferences.image ? "Current profile photo" : "",
        phone: currentMember?.phone ?? profilePreferences.phone ?? "",
        location: currentMember?.location ?? profilePreferences.location ?? "",
        bio: currentMember?.bio ?? profilePreferences.bio ?? "",
        skills: (currentMember?.skills ?? profilePreferences.skills ?? []).join(", "),
        website: currentMember?.socialLinks?.portfolio ?? currentMember?.website ?? profilePreferences.socialLinks?.portfolio ?? profilePreferences.website ?? "",
        linkedin: currentMember?.socialLinks?.linkedin ?? profilePreferences.socialLinks?.linkedin ?? "",
        facebook: currentMember?.socialLinks?.facebook ?? profilePreferences.socialLinks?.facebook ?? "",
        github: currentMember?.socialLinks?.github ?? profilePreferences.socialLinks?.github ?? "",
        followUpChannel: currentMember?.followUpChannel ?? profilePreferences.followUpChannel ?? "email",
        whatsappLink: currentMember?.whatsappLink ?? profilePreferences.whatsappLink ?? "",
      };
      savedValues.current = values;
      setName(values.name);
      setPersonalEmail(values.personalEmail);
      setImage(values.image);
      setImageName(values.imageName);
      setPhone(values.phone);
      setLocation(values.location);
      setBio(values.bio);
      setSkills(values.skills);
      setWebsite(values.website);
      setLinkedin(values.linkedin);
      setFacebook(values.facebook);
      setGithub(values.github);
      setFollowUpChannel(values.followUpChannel);
      setWhatsappLink(values.whatsappLink);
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
      const cleanedSkills = Array.from(new Set(skills.split(/[,;\n]/).map((skill) => skill.trim()).filter(Boolean))).slice(0, 20);
      const socialLinks: TeamMemberSocialLinks = { linkedin: linkedin.trim() || undefined, facebook: facebook.trim() || undefined, github: github.trim() || undefined, portfolio: website.trim() || undefined };
      const savedDraft: ProfileValues = { name: name.trim(), personalEmail: personalEmail.trim().toLowerCase(), image: persistentImage ?? null, imageName: persistentImage ? imageName || "Current profile photo" : "", phone: phone.trim(), location: location.trim(), bio: bio.trim(), skills: cleanedSkills.join(", "), website: website.trim(), linkedin: linkedin.trim(), facebook: facebook.trim(), github: github.trim(), followUpChannel, whatsappLink: cleanedWhatsappLink };
      if (member) {
        const members = loadTeamMembers().map((entry) => entry.id === member.id ? { ...entry, name: name.trim(), personalEmail: personalEmail.trim().toLowerCase(), image: persistentImage, phone: phone.trim(), location: location.trim(), bio: bio.trim(), website: website.trim(), skills: cleanedSkills, socialLinks, followUpChannel, whatsappLink: cleanedWhatsappLink, profileComplete: true } : entry);
        saveTeamMembers(members);
        setMember(members.find((entry) => entry.id === member.id) ?? null);
      } else {
        window.localStorage.setItem(`visionary-profile-${user.email.toLowerCase()}`, JSON.stringify({ name: name.trim(), personalEmail: personalEmail.trim().toLowerCase(), image: persistentImage, phone, location, bio, website, skills: cleanedSkills, socialLinks, followUpChannel, whatsappLink: cleanedWhatsappLink }));
      }
      const updatedUser = { ...user, name: name.trim(), personalEmail: personalEmail.trim().toLowerCase() };
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updatedUser));
      savedValues.current = savedDraft;
      setUser(updatedUser);
      setImage(persistentImage ?? null);
      setImageName(persistentImage ? "Current profile photo" : "");
      setSaved(true);
      setEditing(false);
      window.dispatchEvent(new Event("visionary-profile-updated"));
    } catch {
      setSaved(false);
      setSaveError("The profile could not be saved in this browser preview. Use a profile image smaller than 1 MB and try again.");
    }
  }

  function cancelEdit() {
    const values = savedValues.current;
    if (values) {
      setName(values.name);
      setPersonalEmail(values.personalEmail);
      setImage(values.image);
      setImageName(values.imageName);
      setPhone(values.phone);
      setLocation(values.location);
      setBio(values.bio);
      setSkills(values.skills);
      setWebsite(values.website);
      setLinkedin(values.linkedin);
      setFacebook(values.facebook);
      setGithub(values.github);
      setFollowUpChannel(values.followUpChannel);
      setWhatsappLink(values.whatsappLink);
    }
    setEditing(false);
    setSaved(false);
    setSaveError("");
  }

  if (loading) return <div className="rounded-md border border-border bg-white p-8 text-sm text-slate-500">Loading profile…</div>;
  if (!user) return <div className="rounded-md border border-border bg-white p-8"><p className="text-sm font-semibold text-slate-800">Your profile could not be loaded.</p><p className="mt-1 text-xs text-slate-500">Sign in again and reopen your profile.</p></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-md border border-border bg-white p-6 shadow-sm sm:p-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={22} /></span><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">Account settings</p><h2 className="mt-1 font-heading text-2xl font-extrabold text-slate-950">My profile</h2></div></div><div className="inline-flex w-fit rounded-md border border-slate-200 bg-slate-50 p-1" aria-label="Profile mode"><button type="button" aria-pressed={!editing} onClick={() => editing ? cancelEdit() : setEditing(false)} className={`inline-flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold transition ${!editing ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><Eye size={14} />Preview</button><button type="button" aria-pressed={editing} onClick={() => setEditing(true)} className={`inline-flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold transition ${editing ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><Pencil size={14} />Edit</button></div></div><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{editing ? "Update your personal details, skills, and professional links, then save your profile." : "Preview your profile details. Your business email, workspace role, and title are managed by an administrator."}</p></section>

      <form onSubmit={saveProfile} className="space-y-5">
        <fieldset disabled={!editing} className="contents profile-editor-fieldset">
        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">01</span><h3 className="font-heading text-base font-bold text-slate-900">Personal information</h3></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input required value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} className={inputClass} /></label><label className={labelClass}>Personal email<input type="email" value={personalEmail} onChange={(event) => { setPersonalEmail(event.target.value); setSaved(false); }} className={inputClass} placeholder="name@example.com" /></label><label className={labelClass}>Phone number<input type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setSaved(false); }} className={inputClass} placeholder="Optional contact number" /></label><label className={labelClass}>Location<input value={location} onChange={(event) => { setLocation(event.target.value); setSaved(false); }} className={inputClass} placeholder="City, country" /></label></div><label className={`mt-4 block ${labelClass}`}>Short introduction<textarea value={bio} onChange={(event) => { setBio(event.target.value); setSaved(false); }} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Share a short professional introduction for your team profile." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{bio.length}/500</span></label></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">02</span><h3 className="font-heading text-base font-bold text-slate-900">Skills and professional links</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Add skills separated by commas, plus links that help your team or clients learn more about your work.</p><label className={`mt-4 block ${labelClass}`}>Skills<input value={skills} onChange={(event) => { setSkills(event.target.value); setSaved(false); }} className={inputClass} placeholder="e.g. React, UI design, SEO, project management" /><span className="mt-1.5 block text-[11px] font-normal text-slate-500">Use commas between skills. You can add up to 20.</span></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>LinkedIn URL<input type="url" value={linkedin} onChange={(event) => { setLinkedin(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://linkedin.com/in/…" /></label><label className={labelClass}>GitHub URL<input type="url" value={github} onChange={(event) => { setGithub(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://github.com/…" /></label><label className={labelClass}>Facebook URL<input type="url" value={facebook} onChange={(event) => { setFacebook(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://facebook.com/…" /></label><label className={labelClass}>Portfolio URL<input type="url" value={website} onChange={(event) => { setWebsite(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://yourportfolio.com" /></label></div></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">03</span><h3 className="font-heading text-base font-bold text-slate-900">Profile image</h3></div><div className="mt-5 max-w-3xl"><ImageSourceField title="Profile photo" value={image} name={imageName} onChange={(url, selectedName) => { setImage(url); setImageName(selectedName); setSaved(false); }} recommendations={["Portrait: 800 × 1000 px (4:5)", "Keep your face centered in the frame."]} aspectClass="aspect-[4/5]" /></div></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">04</span><h3 className="font-heading text-base font-bold text-slate-900">Follow-up preferences</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Choose where you prefer to receive task, project, and opportunity follow-ups.</p><fieldset className="mt-5"><legend className={labelClass}>Follow up with</legend><div className="mt-2 inline-flex rounded-md border border-slate-200 bg-slate-50 p-1"><button type="button" aria-pressed={followUpChannel === "email"} onClick={() => { setFollowUpChannel("email"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "email" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><Mail size={15} />Email</button><button type="button" aria-pressed={followUpChannel === "whatsapp"} onClick={() => { setFollowUpChannel("whatsapp"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "whatsapp" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><MessageCircle size={15} />WhatsApp</button></div></fieldset><label className={`mt-5 block max-w-2xl ${labelClass}`}>WhatsApp link <span className="font-normal text-slate-400">(optional)</span><input type="url" value={whatsappLink} onChange={(event) => { setWhatsappLink(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://wa.me/15551234567"/><span className="mt-1.5 block text-[11px] font-normal leading-5 text-slate-500">Add your WhatsApp click-to-chat link with your country code. If WhatsApp is selected, this link will be used for follow-ups.</span></label><p className="mt-4 rounded-md bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-600">Automated reminders will become available after the company WhatsApp account and scheduled messaging are connected.</p></section>

        <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-extrabold text-primary">05</span><h3 className="font-heading text-base font-bold text-slate-900">Work identity</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">These details are set by the workspace administrator and cannot be changed here.</p><div className={`mt-4 grid gap-4 sm:grid-cols-2 ${user.role === "admin" ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}><label className={labelClass}>Business email<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.email} className={readonlyClass + " pr-9"} /></span></label><label className={labelClass}>Workspace role<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.label} className={readonlyClass + " pr-9"} /></span></label><label className={labelClass}>Title<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.jobTitle} className={readonlyClass + " pr-9"} /></span></label>{user.role !== "admin" && <label className={labelClass}>Employment type<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.employmentType ?? "Full-time"} className={readonlyClass + " pr-9"} /></span></label>}</div></section>

        </fieldset>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><p aria-live="polite" className={`text-xs font-medium ${saveError ? "text-rose-700" : "text-emerald-700"}`}>{saveError || (!editing && saved && <><Check size={14} className="mr-1 inline" />Profile saved in this browser preview.</>)}</p>{editing && <div className="flex flex-col-reverse gap-2 sm:flex-row"><button type="button" onClick={cancelEdit} className="inline-flex h-11 items-center justify-center rounded-md border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button><button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-bold text-white transition hover:bg-primary-hover"><Save size={15} />Save profile</button></div>}</div>
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Profile updates are saved in this browser preview only. Your public profile will appear only after an administrator approves it in Team Profiles.</p>
      </form>
      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-slate-100 text-slate-600"><KeyRound size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Account recovery</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Request a secure account recovery email to reset your username and password.</p><div className="mt-4"><button type="button" disabled className="inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-400"><KeyRound size={14} />Reset username and password</button></div><p className="mt-3 text-[11px] leading-5 text-slate-500">Account recovery will be enabled after secure authentication and email delivery are connected.</p></section>
    </div>
  );
}
