"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, LockKeyhole, Mail, MessageCircle, Pencil, Save, UserRound } from "lucide-react";
import { AccountRecovery } from "@/components/authentication/account-recovery";
import { ProfilePageSkeleton } from "@/components/dashboard/profile-page-skeleton";
import { ProfileReadPhoto, ProfileReadSection } from "@/components/dashboard/profile-read-view";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { DEMO_SESSION_KEY } from "@/features/authentication/demo-accounts";
import { makeImagePersistent, type EmploymentType } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const readonlyClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-500 outline-none";
const labelClass = "text-xs font-semibold text-slate-700";

type CurrentUser = { name: string; label: string; jobTitle: string; role: string; email: string; personalEmail?: string; employmentType?: EmploymentType; canManageSite: boolean };
type ProfileValues = { name: string; personalEmail: string; image: string | null; imageName: string; phone: string; location: string; bio: string; skills: string; website: string; linkedin: string; facebook: string; github: string; followUpChannel: "email" | "whatsapp"; whatsappLink: string };

export function MyProfileEditor() {
  const [user, setUser] = useState<CurrentUser | null>(null);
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
    const controller = new AbortController();
    void dashboardFetch("/api/staff-profile", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { profile } = await response.json() as { profile: {
          name: string; personalEmail: string; image: string | null; phone: string; location: string;
          bio: string; skills: string[]; website: string; portfolio: string; linkedin: string; github: string;
          facebook: string; followUpChannel: "email" | "whatsapp"; whatsappLink: string;
          title: string; employmentType: string | null; role: string; email: string;
        } };
        if (controller.signal.aborted) return;
        const role = profile.role.toLowerCase();
        const labels: Record<string, string> = { admin: "Administrator", employee: "Employee", salesperson: "Salesperson" };
        const employment: Record<string, EmploymentType> = { FULL_TIME: "Full-time", PART_TIME: "Part-time", CONTRACT: "Contract", INTERNSHIP: "Internship" };
        setUser({ name: profile.name, label: labels[role] ?? role, jobTitle: profile.title, role, email: profile.email, employmentType: profile.employmentType ? employment[profile.employmentType] : undefined, canManageSite: false });
        const values: ProfileValues = {
          ...profile, imageName: profile.image ? "Current profile photo" : "", skills: profile.skills.join(", "),
          website: profile.portfolio,
        };
        savedValues.current = values;
        setName(values.name); setPersonalEmail(values.personalEmail); setImage(values.image); setImageName(values.imageName);
        setPhone(values.phone); setLocation(values.location); setBio(values.bio); setSkills(values.skills);
        setWebsite(values.website); setLinkedin(values.linkedin); setFacebook(values.facebook); setGithub(values.github);
        setFollowUpChannel(values.followUpChannel); setWhatsappLink(values.whatsappLink);
      }).catch(() => { if (!controller.signal.aborted) setUser(null); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaveError("");
    try {
      const persistentImage = await makeImagePersistent(image);
      const cleanedSkills = Array.from(new Set(skills.split(/[,;\n]/).map(skill => skill.trim()).filter(Boolean))).slice(0, 20);
      const response = await dashboardFetch("/api/staff-profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, personalEmail, image: persistentImage ?? "", phone, location, bio, skills: cleanedSkills,
          website, linkedin, github, facebook, followUpChannel, whatsappLink }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save profile.");
      const values: ProfileValues = { name: name.trim(), personalEmail: personalEmail.trim(), image: persistentImage ?? null,
        imageName: persistentImage ? "Current profile photo" : "", phone: phone.trim(), location: location.trim(), bio: bio.trim(),
        skills: cleanedSkills.join(", "), website: website.trim(), linkedin: linkedin.trim(), github: github.trim(),
        facebook: facebook.trim(), followUpChannel, whatsappLink: whatsappLink.trim() };
      savedValues.current = values;
      setImage(values.image); setImageName(values.imageName); setSkills(values.skills);
      const updatedUser = { ...user, name: values.name, personalEmail: values.personalEmail };
      setUser(updatedUser);
      const stored = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (stored) {
        const session = JSON.parse(stored) as Record<string, unknown>;
        sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ ...session, name: values.name, image: values.image }));
      }
      setSaved(true); setEditing(false);
      window.dispatchEvent(new Event("visionary-profile-updated"));
    } catch (error) {
      setSaved(false);
      setSaveError(error instanceof Error ? error.message : "Could not save your profile.");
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

  if (loading) return <ProfilePageSkeleton/>;
  if (!user) return <div className="rounded-md border border-border bg-white p-8"><p className="text-sm font-semibold text-slate-800">Your profile could not be loaded.</p><p className="mt-1 text-xs text-slate-500">Sign in again and reopen your profile.</p></div>;

  return (
    <form className="workspace-directory-layout" onSubmit={saveProfile}>
      <WorkspacePageLayout
        icon={<UserRound size={20}/>}
        title="My profile"
        description="Manage your personal and professional details."
        headerAction={<div className="flex items-center gap-2">
          {editing ? <>
            <button type="button" onClick={cancelEdit} className="h-10 rounded-md border border-slate-200 px-4 text-sm font-semibold">Cancel</button>
            <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Save size={15}/>Save profile</button>
          </> : <button type="button" onClick={() => { setEditing(true); setSaved(false); }} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Pencil size={15}/>Edit profile</button>}
        </div>}
        leftPanel={!editing ? <div className="space-y-6">
          <ProfileReadSection title="Personal information" rows={[
            { label: "Full name", value: name }, { label: "Personal email", value: personalEmail },
            { label: "Phone number", value: phone }, { label: "Location", value: location },
            { label: "Short introduction", value: bio }
          ]}/>
          <ProfileReadSection divided title="Skills and professional links" rows={[
            { label: "Skills", value: skills }, { label: "LinkedIn", value: linkedin, link: true },
            { label: "GitHub", value: github, link: true }, { label: "Facebook", value: facebook, link: true },
            { label: "Portfolio", value: website, link: true }
          ]}/>
          <ProfileReadSection divided title="Work identity" rows={[
            { label: "Workspace role", value: user.label },
            { label: "Title", value: user.jobTitle }, ...(user.role !== "admin" ? [{ label: "Employment type", value: user.employmentType ?? "Full-time" }] : [])
          ]}/>
        </div> : <fieldset disabled={!editing} className="profile-editor-fieldset space-y-6">
          <section className="min-w-0"><div className="flex items-center gap-2"><h3 className="font-heading text-base font-bold text-slate-900">Personal information</h3></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input required value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} className={inputClass} /></label><label className={labelClass}>Personal email<input type="email" value={personalEmail} onChange={(event) => { setPersonalEmail(event.target.value); setSaved(false); }} className={inputClass} placeholder="name@example.com" /></label><label className={labelClass}>Phone number<input type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setSaved(false); }} className={inputClass} placeholder="Optional contact number" /></label><label className={labelClass}>Location<input value={location} onChange={(event) => { setLocation(event.target.value); setSaved(false); }} className={inputClass} placeholder="City, country" /></label></div><label className={`mt-4 block ${labelClass}`}>Short introduction<textarea value={bio} onChange={(event) => { setBio(event.target.value); setSaved(false); }} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Share a short professional introduction for your team profile." /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{bio.length}/500</span></label></section>
          <div className="border-t border-slate-200 pt-6"><section className="min-w-0"><div className="flex items-center gap-2"><h3 className="font-heading text-base font-bold text-slate-900">Skills and professional links</h3></div><label className={`mt-4 block ${labelClass}`}>Skills<input value={skills} onChange={(event) => { setSkills(event.target.value); setSaved(false); }} className={inputClass} placeholder="e.g. React, UI design, SEO, project management" /></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>LinkedIn URL<input type="url" value={linkedin} onChange={(event) => { setLinkedin(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://linkedin.com/in/…" /></label><label className={labelClass}>GitHub URL<input type="url" value={github} onChange={(event) => { setGithub(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://github.com/…" /></label><label className={labelClass}>Facebook URL<input type="url" value={facebook} onChange={(event) => { setFacebook(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://facebook.com/…" /></label><label className={labelClass}>Portfolio URL<input type="url" value={website} onChange={(event) => { setWebsite(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://yourportfolio.com" /></label></div></section></div>
          <details className="border-t border-slate-200 pt-5"><summary className="cursor-pointer text-sm font-semibold text-slate-700">Work identity</summary><div className="mt-4"><section className="min-w-0"><div className="flex items-center gap-2"><h3 className="font-heading text-base font-bold text-slate-900">Work identity</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">These details are set by the workspace administrator and cannot be changed here.</p><div className={`mt-4 grid gap-4 sm:grid-cols-2 ${user.role === "admin" ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}><label className={labelClass}>Workspace role<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.label} className={readonlyClass + " pr-9"} /></span></label><label className={labelClass}>Title<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.jobTitle} className={readonlyClass + " pr-9"} /></span></label>{user.role !== "admin" && <label className={labelClass}>Employment type<span className="relative block"><LockKeyhole size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /><input readOnly value={user.employmentType ?? "Full-time"} className={readonlyClass + " pr-9"} /></span></label>}</div></section></div></details>
        </fieldset>}
        rightPanel={<div className="space-y-6">
          {!editing ? <>
            <ProfileReadPhoto image={image}/>
            <ProfileReadSection divided title="Follow-up preferences" rows={[
              { label: "Follow up with", value: followUpChannel === "email" ? "Email" : "WhatsApp" },
              ...(followUpChannel === "whatsapp" && whatsappLink ? [{ label: "WhatsApp link", value: whatsappLink, link: true }] : [])
            ]}/>
          </> : <fieldset disabled={!editing} className="profile-editor-fieldset space-y-6">
            <section className="min-w-0"><div className="flex items-center gap-2"><h3 className="font-heading text-base font-bold text-slate-900">Profile image</h3></div><div className="mt-5 max-w-3xl"><ImageSourceField title="Profile photo" value={image} name={imageName} onChange={(url, selectedName) => { setImage(url); setImageName(selectedName); setSaved(false); }} recommendations={["800 × 800 px (1:1)"]} compact aspectClass="aspect-square" /></div></section>
            <div className="border-t border-slate-200 pt-6"><section className="min-w-0"><div className="flex items-center gap-2"><h3 className="font-heading text-base font-bold text-slate-900">Follow-up preferences</h3></div><fieldset className="mt-5"><legend className={labelClass}>Follow up with</legend><div className="mt-2 inline-flex rounded-md border border-slate-200 bg-slate-50 p-1"><button type="button" aria-pressed={followUpChannel === "email"} onClick={() => { setFollowUpChannel("email"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "email" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><Mail size={15} />Email</button><button type="button" aria-pressed={followUpChannel === "whatsapp"} onClick={() => { setFollowUpChannel("whatsapp"); setSaved(false); }} className={`inline-flex h-10 items-center gap-2 rounded px-4 text-sm font-semibold transition ${followUpChannel === "whatsapp" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"}`}><MessageCircle size={15} />WhatsApp</button></div></fieldset><label className={`mt-5 block max-w-2xl ${labelClass}`}>WhatsApp link <span className="font-normal text-slate-400">(optional)</span><input type="url" value={whatsappLink} onChange={(event) => { setWhatsappLink(event.target.value); setSaved(false); }} className={inputClass} placeholder="https://wa.me/15551234567"/></label></section></div>
          </fieldset>}
          <div className="border-t border-slate-200 pt-6"><AccountRecovery/></div>
          <p aria-live="polite" className={saveError ? "text-sm text-rose-700" : "text-sm text-emerald-700"}>{saveError || (saved && <><Check size={14} className="mr-1 inline"/>Profile saved.</>)}</p>
        </div>}
      />
    </form>
  );
}
