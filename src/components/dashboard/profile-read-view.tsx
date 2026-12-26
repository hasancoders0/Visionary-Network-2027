"use client";

import Image from "next/image";
import { UserRound } from "lucide-react";

export function ProfileReadSection({ title, rows, divided = false }: {
  title: string;
  rows: { label: string; value?: string | null; link?: boolean }[];
  divided?: boolean;
}) {
  return <section className={divided ? "border-t border-slate-200 pt-6" : undefined}>
    <h2 className="font-heading text-base font-bold text-slate-900">{title}</h2>
    <dl className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
      {rows.map(({ label, value, link }) => {
        let safeLink = false;
        if (link && value) { try { safeLink = ["https:", "http:"].includes(new URL(value).protocol); } catch {} }
        return <div key={label} className="min-w-0">
          <dt className="text-xs font-medium text-slate-500">{label}</dt>
          <dd className="mt-1 break-words whitespace-pre-wrap text-sm font-medium text-slate-800">
            {safeLink ? <a href={value!} target="_blank" rel="noreferrer" className="text-primary hover:underline">{value}</a> : value || "—"}
          </dd>
        </div>;
      })}
    </dl>
  </section>;
}

export function ProfileReadPhoto({ image }: { image?: string | null }) {
  return <section>
    <h2 className="font-heading text-base font-bold text-slate-900">Profile image</h2>
    {image ? <div className="relative mt-4 size-24 overflow-hidden rounded-full border border-slate-200">
      <Image src={image} alt="Profile photo" fill unoptimized className="object-cover"/>
    </div> : <div className="mt-4 flex size-20 items-center justify-center rounded-full bg-slate-100 text-slate-400"><UserRound size={32}/><span className="sr-only">No profile photo</span></div>}
  </section>;
}
