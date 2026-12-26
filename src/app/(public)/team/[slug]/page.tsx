import { publicMetadata, absoluteUrl } from "@/lib/seo/public-seo";
import { StructuredData } from "@/lib/seo/structured-data";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { PublicImage } from "@/components/public/public-image";
import { getPublicTeamProfiles } from "@/lib/public-team";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const member = (await getPublicTeamProfiles()).find(p => p.slug === slug);
  if (!member) notFound();
  return publicMetadata({ path: "/team/" + encodeURIComponent(slug), title: member.name + " – " + member.title, description: member.introduction || member.bio || member.title, image: member.image });
}

export default async function PublicTeamMemberPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const members = await getPublicTeamProfiles().catch((error) => {
    console.error("[public/team/member] Could not load visible profiles:", error);
    return [];
  });
  const member = members.find((profile) => profile.slug === slug);
  if (!member) notFound();

  return (
    <main>
      <StructuredData data={{ "@context": "https://schema.org", "@type": "Person", name: member.name, jobTitle: member.title, url: absoluteUrl("/team/" + encodeURIComponent(slug)), ...(member.image ? { image: absoluteUrl(member.image) } : {}) }}/>
      <section className="relative isolate overflow-hidden border-b border-blue-100 bg-[#f5f8fc]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_45%,rgba(191,219,254,0.45),transparent_34%),linear-gradient(120deg,#f8fafc_0%,#f1f6fd_58%,#f8fafc_100%)]" />
        <div aria-hidden="true" className="home-grid pointer-events-none absolute inset-0 -z-10 opacity-15" />
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.1fr_.9fr] lg:gap-14 lg:px-10 lg:py-16">
          <div className="border-l-[3px] border-primary pl-5 sm:pl-7">
            <p className="text-[11px] font-bold uppercase tracking-[.15em] text-primary">Team profile</p>
            <h1 className="mt-3 font-heading text-4xl font-bold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl">{member.name}</h1>
            <p className="mt-3 text-lg font-semibold text-slate-700">{member.title}</p>
            {member.introduction && <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">{member.introduction}</p>}
          </div>
          <figure className="relative mx-auto w-full max-w-[420px] border border-blue-200 bg-white p-3 sm:p-4">
            <div className="relative aspect-square overflow-hidden bg-slate-100">
              {member.image ? <PublicImage src={member.image} alt={member.name} fill priority sizes="(max-width:1024px) 85vw, 34vw" className="object-cover object-top"/> : <div className="flex size-full items-center justify-center font-heading text-6xl font-bold text-slate-400">{member.name.split(/\s+/).map((name) => name[0]).slice(0,2).join("").toUpperCase()}</div>}
              <figcaption className="absolute bottom-4 right-4 border border-white/20 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm">{member.title}</figcaption>
            </div>
          </figure>
        </div>
      </section>

      <section className="px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.25fr_.75fr] lg:gap-12">
          <article className="border border-slate-200 bg-white p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Profile</p>
            <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">About {member.name.split(/\s+/)[0]}</h2>
            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">{member.bio || member.introduction}</p>
          </article>
          <aside className="border border-slate-200 bg-[#f7f9fc] p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-primary">Areas of expertise</p>
            <h2 className="mt-2 font-heading text-xl font-bold tracking-tight text-slate-950">Core skills</h2>
            {member.skills.length ? <ul className="mt-5 space-y-3">{member.skills.map((skill) => <li key={skill} className="flex items-start gap-3 border-b border-slate-200 pb-3 text-sm font-medium text-slate-700 last:border-0 last:pb-0"><Check size={16} className="mt-0.5 shrink-0 text-emerald-600"/>{skill}</li>)}</ul> : <p className="mt-4 text-sm leading-6 text-slate-600">Professional focus areas will be added here.</p>}
          </aside>
        </div>
      </section>
    </main>
  );
}
