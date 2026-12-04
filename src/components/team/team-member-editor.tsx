"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, LockKeyhole, Save, UserRound } from "lucide-react";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { loadTeamMembers, makeImagePersistent, saveTeamMembers, type EmploymentType, type TeamMemberRecord, type TeamMemberSocialLinks, type TeamMemberStatus, type TeamRole } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";
const employmentTypes: EmploymentType[] = ["Full-time", "Part-time", "Contract", "Internship"];
const accountStatuses: TeamMemberStatus[] = ["Active", "On leave", "Terminated"];

export function TeamMemberEditor({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [member, setMember] = useState<TeamMemberRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Exclude<TeamRole, "Admin">>("Employee");
  const [employmentType, setEmploymentType] = useState<EmploymentType>("Full-time");
  const [status, setStatus] = useState<TeamMemberStatus>("Active");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [website, setWebsite] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [facebook, setFacebook] = useState("");
  const [github, setGithub] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState("");
  const [canManageSite, setCanManageSite] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const current = loadTeamMembers().find((entry) => entry.id === memberId && entry.role !== "Admin" && !entry.removedAt) ?? null;
    setMember(current);
    if (current) {
      setName(current.name);
      setPersonalEmail(current.personalEmail ?? "");
      setBusinessEmail(current.email);
      setUsername(current.username ?? "");
      setTitle(current.title);
      setRole(current.role === "Salesperson" ? "Salesperson" : "Employee");
      setEmploymentType(current.employmentType ?? "Full-time");
      setStatus(current.status);
      setPhone(current.phone ?? "");
      setLocation(current.location ?? "");
      setBio(current.bio ?? "");
      setSkills((current.skills ?? []).join(", "));
      setWebsite(current.socialLinks?.portfolio ?? current.website ?? "");
      setLinkedin(current.socialLinks?.linkedin ?? "");
      setFacebook(current.socialLinks?.facebook ?? "");
      setGithub(current.socialLinks?.github ?? "");
      setImage(current.image ?? null);
      setImageName(current.image ? "Current profile photo" : "");
      setCanManageSite(current.canManageSite);
    }
    setLoading(false);
  }, [memberId]);

  async function saveMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!member) return;
    setError("");
    const normalizedEmail = businessEmail.trim().toLowerCase();
    const normalizedPersonalEmail = personalEmail.trim().toLowerCase();
    const normalizedUsername = username.trim();
    const members = loadTeamMembers();
    if (normalizedUsername && normalizedUsername.length < 3) {
      setError("A username must contain at least 3 characters.");
      return;
    }
    if (members.some((entry) => entry.id !== member.id && !entry.removedAt && entry.email.toLowerCase() === normalizedEmail)) {
      setError("Another workspace member already uses this business email.");
      return;
    }
    if (normalizedPersonalEmail && members.some((entry) => entry.id !== member.id && !entry.removedAt && entry.personalEmail?.toLowerCase() === normalizedPersonalEmail)) {
      setError("Another workspace member already uses this personal email.");
      return;
    }
    if (normalizedUsername && members.some((entry) => entry.id !== member.id && !entry.removedAt && entry.username?.toLowerCase() === normalizedUsername.toLowerCase())) {
      setError("That username is already in use.");
      return;
    }
    try {
      const persistentImage = await makeImagePersistent(image);
      const cleanedSkills = Array.from(new Set(skills.split(/[,;\n]/).map((skill) => skill.trim()).filter(Boolean))).slice(0, 20);
      const socialLinks: TeamMemberSocialLinks = { linkedin: linkedin.trim() || undefined, facebook: facebook.trim() || undefined, github: github.trim() || undefined, portfolio: website.trim() || undefined };
      const updated: TeamMemberRecord = {
        ...member,
        name: name.trim(),
        personalEmail: normalizedPersonalEmail,
        email: normalizedEmail,
        username: normalizedUsername || undefined,
        title: title.trim(),
        role,
        employmentType,
        status: member.status === "Invitation pending" ? "Invitation pending" : status,
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim(),
        website: website.trim(),
        skills: cleanedSkills,
        socialLinks,
        image: persistentImage,
        canManageSite: role === "Employee" && canManageSite,
      };
      saveTeamMembers(members.map((entry) => entry.id === member.id ? updated : entry));
      window.dispatchEvent(new Event("visionary-account-updated"));
      setMember(updated);
      setSaved(true);
      router.refresh();
    } catch (saveFailure) {
      setError(saveFailure instanceof Error ? saveFailure.message : "The member details could not be saved in this browser preview.");
    }
  }

  if (loading) return <div className="rounded-md border border-border bg-white p-8 text-sm text-slate-500">Loading member…</div>;
  if (!member) return <section className="rounded-md border border-border bg-white p-8"><h2 className="font-heading text-xl font-bold text-slate-900">Member not found</h2><p className="mt-2 text-sm text-slate-500">This member may have been removed from the browser preview.</p><Link href="/team-management" className="mt-5 inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-700"><ArrowLeft size={14} />Back to team management</Link></section>;

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><Link href="/team-management" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-primary"><ArrowLeft size={14} />Back to team management</Link><p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-primary">People and access</p><h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-slate-950">Edit team member</h2><p className="mt-2 text-sm leading-6 text-slate-500">Update this member’s contact information, work identity, account username, and status.</p></div>

    <form onSubmit={saveMember} className="space-y-5">
      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Personal information</h3></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input required value={name} onChange={(event) => setName(event.target.value)} className={inputClass} /></label><label className={labelClass}>Personal email<input type="email" value={personalEmail} onChange={(event) => setPersonalEmail(event.target.value)} className={inputClass} placeholder="name@example.com" /></label><label className={labelClass}>Phone number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} placeholder="Optional contact number" /></label><label className={labelClass}>Location<input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} placeholder="City, country" /></label></div><label className={`mt-4 block ${labelClass}`}>Short introduction<textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Professional introduction" /></label><div className="mt-5 max-w-3xl"><ImageSourceField title="Profile photo" value={image} name={imageName} onChange={(url, selectedName) => { setImage(url); setImageName(selectedName); }} recommendations={["Portrait: 800 × 1000 px (4:5)", "Keep the face centered in the frame."]} aspectClass="aspect-[4/5]" /></div></section>

      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><UserRound size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Skills and professional links</h3></div><label className={`mt-4 block ${labelClass}`}>Skills<input value={skills} onChange={(event) => setSkills(event.target.value)} className={inputClass} placeholder="e.g. React, UI design, SEO, project management" /><span className="mt-1.5 block text-[11px] font-normal text-slate-500">Use commas between skills. You can add up to 20.</span></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>LinkedIn URL<input type="url" value={linkedin} onChange={(event) => setLinkedin(event.target.value)} className={inputClass} placeholder="https://linkedin.com/in/…" /></label><label className={labelClass}>GitHub URL<input type="url" value={github} onChange={(event) => setGithub(event.target.value)} className={inputClass} placeholder="https://github.com/…" /></label><label className={labelClass}>Facebook URL<input type="url" value={facebook} onChange={(event) => setFacebook(event.target.value)} className={inputClass} placeholder="https://facebook.com/…" /></label><label className={labelClass}>Portfolio URL<input type="url" value={website} onChange={(event) => setWebsite(event.target.value)} className={inputClass} placeholder="https://yourportfolio.com" /></label></div></section>

      <section className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-7"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-blue-50 text-primary"><LockKeyhole size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Work and account access</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">These settings are administrator-managed and appear as read-only information in the member’s profile.</p><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Business email<input required type="email" value={businessEmail} onChange={(event) => setBusinessEmail(event.target.value)} className={inputClass} /></label><label className={labelClass}>Username<input minLength={3} value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} placeholder="Set or update username" /></label><label className={labelClass}>Role<select value={role} onChange={(event) => { const next = event.target.value as Exclude<TeamRole, "Admin">; setRole(next); if (next !== "Employee") setCanManageSite(false); }} className={inputClass}><option>Employee</option><option>Salesperson</option></select></label><label className={labelClass}>Title<input required value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} /></label><label className={labelClass}>Employment type<select value={employmentType} onChange={(event) => setEmploymentType(event.target.value as EmploymentType)} className={inputClass}>{employmentTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label className={labelClass}>{member.status === "Invitation pending" ? "Invitation status" : "Employment status"}{member.status === "Invitation pending" ? <><span className={`${inputClass} flex items-center border-amber-200 bg-amber-50 font-semibold text-amber-800`}>Invitation pending</span><span className="mt-1.5 block text-[11px] font-normal text-slate-500">Employment status can be set after the member accepts the invitation.</span></> : <select value={status} onChange={(event) => setStatus(event.target.value as TeamMemberStatus)} className={inputClass}>{accountStatuses.map((item) => <option key={item}>{item}</option>)}</select>}</label></div>{role === "Employee" && <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-blue-100 bg-blue-50/50 p-4"><input type="checkbox" checked={canManageSite} onChange={(event) => setCanManageSite(event.target.checked)} className="mt-0.5 size-4 accent-blue-600" /><span><span className="block text-sm font-bold text-slate-800">Can manage the public website</span><span className="mt-1 block text-xs leading-5 text-slate-600">Allows access to website content pages and Site Settings.</span></span></label>}</section>

      <section className="rounded-md border border-slate-200 bg-slate-50/80 p-5 sm:p-6"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-white text-slate-500"><KeyRound size={16} /></span><h3 className="font-heading text-base font-bold text-slate-900">Password</h3></div><p className="mt-2 text-xs leading-5 text-slate-600">Password resets will be available after secure authentication and email delivery are connected. Passwords are never stored in this browser preview.</p><button type="button" disabled className="mt-4 inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-400">Send password reset link</button></section>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">{error}</p>}
      {saved && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800">Member details saved in this browser preview.</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Link href="/team-management" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</Link><button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><Save size={14} />Save changes</button></div>
      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-5 text-amber-900">Member details and status are saved in this browser preview only. Connect the database and authentication service before managing real accounts.</p>
    </form>
  </div>;
}
