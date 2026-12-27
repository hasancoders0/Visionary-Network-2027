"use client";
import { dashboardFetch } from "@/features/dashboard/dashboard-cache";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LockKeyhole, Pencil, Save, UserRound } from "lucide-react";
import { ProfileReadPhoto, ProfileReadSection } from "@/components/dashboard/profile-read-view";
import { WorkspacePageLayout } from "@/components/layouts/workspace-page-layout";
import { ImageSourceField } from "@/components/shared/image-source-field";
import { makeImagePersistent, type EmploymentType, type TeamMemberRecord, type TeamMemberSocialLinks, type TeamMemberStatus, type TeamRole } from "@/features/team/team-preview-store";

const inputClass = "mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10";
const labelClass = "text-xs font-semibold text-slate-700";
const employmentTypes: EmploymentType[] = ["Full-time", "Part-time", "Contract", "Internship"];
const accountStatuses: TeamMemberStatus[] = ["Active", "On leave", "Terminated"];

export function TeamMemberEditor({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [member, setMember] = useState<TeamMemberRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<TeamRole>("Employee");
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
  const [editing, setEditing] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [resetSending, setResetSending] = useState(false);
  const [resetNotice, setResetNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadMember() {
      try {
        const response = await dashboardFetch(`/api/team-management/${encodeURIComponent(memberId)}`, { cache: "no-store" });
        const result = await response.json() as { member?: Record<string, unknown>; error?: string };
        if (!response.ok || !result.member) throw new Error(result.error || "Could not load this team member.");
        const data = result.member;
        const mappedRole: TeamRole = data.role === "SALESPERSON" ? "Salesperson" : data.role === "ADMIN" ? "Admin" : "Employee";
        const mappedStatus: TeamMemberStatus = data.status === "INVITED" ? "Invitation pending" : data.status === "ON_LEAVE" ? "On leave" : data.status === "TERMINATED" || data.status === "DISABLED" ? "Terminated" : "Active";
        const mappedEmploymentType = data.employmentType === "FULL_TIME" ? "Full-time" : data.employmentType === "PART_TIME" ? "Part-time" : data.employmentType === "CONTRACT" ? "Contract" : data.employmentType === "INTERNSHIP" ? "Internship" : "Full-time";
        const socialLinks = { linkedin: typeof data.linkedinUrl === "string" ? data.linkedinUrl : undefined, facebook: typeof data.facebookUrl === "string" ? data.facebookUrl : undefined, github: typeof data.githubUrl === "string" ? data.githubUrl : undefined, portfolio: typeof data.portfolioUrl === "string" ? data.portfolioUrl : undefined };
        const current: TeamMemberRecord = { id: String(data.id), name: String(data.name || ""), email: String(data.businessEmail || data.email || ""), title: String(data.title || ""), role: mappedRole, employmentType: mappedEmploymentType, canManageSite: data.canManageSite === true, publicProfile: data.publicVisible === true, profileComplete: true, status: mappedStatus, username: typeof data.username === "string" ? data.username : undefined, image: typeof data.image === "string" ? data.image : undefined, phone: typeof data.phone === "string" ? data.phone : undefined, location: typeof data.location === "string" ? data.location : undefined, bio: typeof data.bio === "string" ? data.bio : undefined, website: typeof data.website === "string" ? data.website : undefined, skills: Array.isArray(data.skills) ? data.skills.filter((skill): skill is string => typeof skill === "string") : [], socialLinks };
        if (cancelled) return;
        setMember(current);
        setAccountEmail(typeof data.email === "string" ? data.email : "");
        setBusinessEmail(current.email);
        setUsername(current.username ?? "");
        setName(current.name);
        setTitle(current.title);
        setRole(current.role);
        setEmploymentType(current.employmentType ?? "Full-time");
        setStatus(current.status);
        setPhone(current.phone ?? "");
        setLocation(current.location ?? "");
        setBio(current.bio ?? "");
        setSkills((current.skills ?? []).join(", "));
        setWebsite(socialLinks.portfolio ?? current.website ?? "");
        setLinkedin(socialLinks.linkedin ?? "");
        setFacebook(socialLinks.facebook ?? "");
        setGithub(socialLinks.github ?? "");
        setImage(current.image ?? null);
        setImageName(current.image ? "Current profile photo" : "");
        setCanManageSite(current.canManageSite);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load this team member.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadMember();
    return () => { cancelled = true; };
  }, [memberId]);

  async function sendResetLink() {
    if (!member || resetSending) return;
    setResetSending(true);
    setResetNotice(null);
    try {
      const response = await fetch(`/api/team-management/${encodeURIComponent(member.id)}/password-reset`, { method: "POST" });
      const result = await response.json() as { error?: string; sent?: boolean };
      if (!response.ok || !result.sent) throw new Error(result.error || "Could not send the reset link.");
      setResetNotice({ ok: true, text: `Reset link sent to ${accountEmail}. It expires in 30 minutes.` });
    } catch (failure) {
      setResetNotice({ ok: false, text: failure instanceof Error ? failure.message : "Could not send the reset link." });
    } finally { setResetSending(false); }
  }

  function cancelEditing() {
    if (!member) return;
    setName(member.name); setBusinessEmail(member.email); setUsername(member.username ?? "");
    setTitle(member.title); setRole(member.role); setEmploymentType(member.employmentType ?? "Full-time");
    setStatus(member.status); setPhone(member.phone ?? ""); setLocation(member.location ?? "");
    setBio(member.bio ?? ""); setSkills((member.skills ?? []).join(", "));
    setWebsite(member.socialLinks?.portfolio ?? member.website ?? "");
    setLinkedin(member.socialLinks?.linkedin ?? ""); setFacebook(member.socialLinks?.facebook ?? "");
    setGithub(member.socialLinks?.github ?? ""); setImage(member.image ?? null);
    setImageName(member.image ? "Current profile photo" : ""); setCanManageSite(member.canManageSite);
    setError(""); setEditing(false);
  }

  async function saveMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!member) return;
    setError("");
    const normalizedEmail = businessEmail.trim().toLowerCase();
    const normalizedUsername = username.trim();
    if (normalizedUsername && normalizedUsername.length < 3) {
      setError("A username must contain at least 3 characters.");
      return;
    }
    try {
      const persistentImage = await makeImagePersistent(image);
      const cleanedSkills = Array.from(new Set(skills.split(/[,;\n]/).map((skill) => skill.trim()).filter(Boolean))).slice(0, 20);
      const socialLinks: TeamMemberSocialLinks = { linkedin: linkedin.trim() || undefined, facebook: facebook.trim() || undefined, github: github.trim() || undefined, portfolio: website.trim() || undefined };
      const payload = {
        ...member,
        name: name.trim(),
        businessEmail: normalizedEmail,
        username: normalizedUsername,
        title: title.trim(),
        role,
        employmentType,
        status: member.status === "Invitation pending" ? member.status : status,
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim(),
        website: website.trim(),
        skills: cleanedSkills,
        linkedin: socialLinks.linkedin,
        facebook: socialLinks.facebook,
        github: socialLinks.github,
        image: persistentImage,
        canManageSite: role === "Employee" && canManageSite,
      };
      const response = await dashboardFetch(`/api/team-management/${encodeURIComponent(member.id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save this team member.");
      const updated: TeamMemberRecord = { ...member, name: payload.name, email: payload.businessEmail, username: payload.username || undefined, title: payload.title, role: payload.role, employmentType: payload.employmentType, status: payload.status, phone: payload.phone, location: payload.location, bio: payload.bio, website: payload.website, skills: payload.skills, socialLinks, image: persistentImage ?? undefined, canManageSite: payload.canManageSite };
      setMember(updated);
      setAccountEmail(payload.businessEmail);
      setSaved(true);
      setEditing(false);
      router.refresh();
    } catch (saveFailure) {
      setError(saveFailure instanceof Error ? saveFailure.message : "The member details could not be saved to the workspace database.");
    }
  }

  if (loading) return <div className="rounded-md border border-border bg-white p-8 text-sm text-slate-500">Loading member…</div>;
  if (!member) return <WorkspacePageLayout icon={<UserRound size={19} />} title="Edit team member" leftPanel={<><h2 className="font-heading text-lg font-bold text-slate-900">{error ? "Could not load member" : "Member not found"}</h2><p className="mt-2 text-sm text-slate-500">{error || "This member could not be found in the database."}</p></>} />;

  const sectionTitle = (number: string, titleText: string, icon: ReactNode) => <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-3"><span className="border-r border-slate-200 pr-3 font-heading text-base font-bold text-slate-400">{number}</span><span className="text-primary">{icon}</span><h2 className="font-heading text-base font-bold text-slate-900">{titleText}</h2></div>;
  const leftPanel = <form id="team-member-edit-form" onSubmit={saveMember} className="space-y-7">
    <section>{sectionTitle("01", "Personal information", <UserRound size={16} />)}<div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input required value={name} onChange={(event) => setName(event.target.value)} className={inputClass} /></label><label className={labelClass}>Phone number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} placeholder="Optional contact number" /></label><label className={labelClass}>Location<input value={location} onChange={(event) => setLocation(event.target.value)} className={inputClass} placeholder="City, country" /></label></div><label className={`mt-4 block ${labelClass}`}>Short introduction<textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} maxLength={500} className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Professional introduction" /></label></section>
    <section>{sectionTitle("02", "Work and account access", <LockKeyhole size={16} />)}<div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Business email<input required type="email" value={businessEmail} onChange={(event) => setBusinessEmail(event.target.value)} className={inputClass} /></label><label className={labelClass}>Username<input minLength={3} value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} placeholder="Set or update username" /></label><label className={labelClass}>Role<select value={role} disabled={member.role === "Admin"} onChange={(event) => { const next = event.target.value as TeamRole; setRole(next); if (next !== "Employee") setCanManageSite(false); }} className={`${inputClass} disabled:bg-slate-50 disabled:text-slate-500`}><option>Admin</option><option>Employee</option><option>Salesperson</option></select></label><label className={labelClass}>Title<input required value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} /></label>{member.role !== "Admin" && <label className={labelClass}>Employment type<select value={employmentType} onChange={(event) => setEmploymentType(event.target.value as EmploymentType)} className={inputClass}>{employmentTypes.map((type) => <option key={type}>{type}</option>)}</select></label>}<label className={labelClass}>{member.status === "Invitation pending" ? "Invitation status" : "Employment status"}{member.status === "Invitation pending" ? <span className={`${inputClass} flex items-center border-amber-200 bg-amber-50 font-semibold text-amber-800`}>Invitation pending</span> : <select value={status} onChange={(event) => setStatus(event.target.value as TeamMemberStatus)} className={inputClass}>{accountStatuses.map((item) => <option key={item}>{item}</option>)}</select>}</label></div>{role === "Employee" && <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-md border border-blue-100 bg-blue-50/50 p-4"><input type="checkbox" checked={canManageSite} onChange={(event) => setCanManageSite(event.target.checked)} className="mt-0.5 size-4 accent-blue-600" /><span><span className="block text-sm font-bold text-slate-800">Can manage the public website</span><span className="mt-1 block text-xs leading-5 text-slate-600">Allows access to website content pages and Site Settings.</span></span></label>}</section>
    <section>{sectionTitle("03", "Skills and professional links", <UserRound size={16} />)}<label className={`block ${labelClass}`}>Skills<input value={skills} onChange={(event) => setSkills(event.target.value)} className={inputClass} placeholder="e.g. React, UI design, SEO" /></label><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>LinkedIn URL<input type="url" value={linkedin} onChange={(event) => setLinkedin(event.target.value)} className={inputClass} placeholder="https://linkedin.com/in/…" /></label><label className={labelClass}>GitHub URL<input type="url" value={github} onChange={(event) => setGithub(event.target.value)} className={inputClass} placeholder="https://github.com/…" /></label><label className={labelClass}>Facebook URL<input type="url" value={facebook} onChange={(event) => setFacebook(event.target.value)} className={inputClass} placeholder="https://facebook.com/…" /></label><label className={labelClass}>Portfolio URL<input type="url" value={website} onChange={(event) => setWebsite(event.target.value)} className={inputClass} placeholder="https://yourportfolio.com" /></label></div></section>
    <section>{sectionTitle("04", "Password", <KeyRound size={16} />)}<p className="text-sm leading-6 text-slate-600">Send a secure, single-use reset link to the member’s account email{accountEmail ? ` (${accountEmail})` : ""}. The link expires after 30 minutes.</p><button type="button" onClick={() => void sendResetLink()} disabled={resetSending || member.status !== "Active" || !accountEmail} className="mt-3 inline-flex h-9 items-center rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50">{resetSending ? "Sending…" : "Send password reset link"}</button>{member.status !== "Active" && <p className="mt-2 text-xs text-slate-500">Only active members can reset their password.</p>}{resetNotice && <p role={resetNotice.ok ? "status" : "alert"} className={`mt-3 text-xs font-medium ${resetNotice.ok ? "text-emerald-700" : "text-rose-700"}`}>{resetNotice.text}</p>}</section>
    {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">{error}</p>}{saved && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800">Member details saved to the workspace database.</p>}
  </form>;
  const rightPanel = <div className="space-y-6">
    <section><h2 className="font-heading text-sm font-bold text-slate-900">Publishing</h2><button type="submit" form="team-member-edit-form" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white hover:bg-primary-hover"><Save size={14} />Save changes</button><div className="mt-4 flex items-center gap-2"><span className={`size-2 rounded-full ${member.status === "Active" ? "bg-emerald-500" : member.status === "Terminated" ? "bg-rose-500" : "bg-amber-500"}`} /><span className="text-xs font-medium text-slate-600">{member.status}</span><span className="text-xs text-slate-400">· {member.role}</span></div></section>
    <section className="border-t border-slate-200 pt-5"><h2 className="mb-4 font-heading text-sm font-bold text-slate-900">Profile photo</h2><ImageSourceField title="Profile photo" value={image} name={imageName} onChange={(url, selectedName) => { setImage(url); setImageName(selectedName); }} recommendations={["Square: 800 × 800 px (1:1)"]} aspectClass="aspect-square" compact /></section>
    <p className="border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500">Member details are saved to the workspace database.</p>
  </div>;

  const readPanel = <div className="space-y-6">
    <ProfileReadSection title="Personal information" rows={[
      { label: "Full name", value: member.name }, { label: "Phone number", value: member.phone },
      { label: "Location", value: member.location }, { label: "Short introduction", value: member.bio },
    ]}/>
    <ProfileReadSection divided title="Work and account access" rows={[
      { label: "Business email", value: member.email }, { label: "Account email", value: accountEmail },
      { label: "Username", value: member.username }, { label: "Role", value: member.role },
      { label: "Title", value: member.title }, { label: "Status", value: member.status },
      ...(member.role !== "Admin" ? [{ label: "Employment type", value: member.employmentType }] : []),
      ...(member.role === "Employee" ? [{ label: "Can manage public website", value: member.canManageSite ? "Yes" : "No" }] : []),
    ]}/>
    <ProfileReadSection divided title="Skills and professional links" rows={[
      { label: "Skills", value: member.skills?.join(", ") },
      { label: "LinkedIn", value: member.socialLinks?.linkedin, link: true },
      { label: "GitHub", value: member.socialLinks?.github, link: true },
      { label: "Facebook", value: member.socialLinks?.facebook, link: true },
      { label: "Portfolio", value: member.socialLinks?.portfolio, link: true },
    ]}/>
  </div>;
  const readActions = <div className="space-y-6">
    <ProfileReadPhoto image={member.image}/>
    <section className="border-t border-slate-200 pt-6">
      <h2 className="font-heading text-base font-bold text-slate-900">Password</h2>
      <p className="mt-3 text-xs leading-5 text-slate-600">Send a single-use reset link to {accountEmail || "the account email"}.</p>
      <button type="button" onClick={() => void sendResetLink()} disabled={resetSending || member.status !== "Active" || !accountEmail} className="mt-3 inline-flex h-9 items-center rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 disabled:opacity-50">{resetSending ? "Sending…" : "Send password reset link"}</button>
      {resetNotice && <p role={resetNotice.ok ? "status" : "alert"} className={`mt-3 text-xs font-medium ${resetNotice.ok ? "text-emerald-700" : "text-rose-700"}`}>{resetNotice.text}</p>}
    </section>
    {saved && <p role="status" className="text-sm text-emerald-700">Member details saved.</p>}
  </div>;
  const actions = editing ? <div className="flex gap-2">
    <button type="button" onClick={cancelEditing} className="inline-flex h-10 items-center rounded-md border border-slate-200 px-4 text-sm font-semibold text-slate-700">Cancel</button>
    <button type="submit" form="team-member-edit-form" className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Save size={15}/>Save changes</button>
  </div> : <button type="button" onClick={() => { setEditing(true); setSaved(false); }} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-white"><Pencil size={15}/>Edit profile</button>;
  return <WorkspacePageLayout icon={<UserRound size={19} />} title={editing ? "Edit team member" : "Team member profile"} description={editing ? `Update ${member.name}’s profile and workspace access.` : `${member.name}’s profile and workspace access.`} headerAction={actions} leftPanel={editing ? leftPanel : readPanel} rightPanel={editing ? rightPanel : readActions} rightPanelLabel="Member actions" className="team-member-editor" panelPaddingClassName="p-4 sm:p-6" />;
}
