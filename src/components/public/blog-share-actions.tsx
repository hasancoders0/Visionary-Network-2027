"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export function BlogShareActions({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const encodedTitle = encodeURIComponent(title);

  function share(destination: "linkedin" | "x") {
    const url = encodeURIComponent(window.location.href);
    const target = destination === "linkedin" ? "https://www.linkedin.com/sharing/share-offsite/?url=" + url : "https://twitter.com/intent/tweet?url=" + url + "&text=" + encodedTitle;
    window.open(target, "_blank", "noopener,noreferrer");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return <div className="mt-4 grid grid-cols-2 gap-2">
    <button type="button" onClick={copyLink} className="inline-flex min-h-10 items-center justify-center gap-2 border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-primary/40 hover:text-primary" aria-label="Copy article link">
      {copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? "Copied" : "Copy link"}
    </button>
    <button type="button" onClick={() => share("linkedin")} className="inline-flex min-h-10 items-center justify-center gap-2 border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-primary/40 hover:text-primary"><Share2 size={15}/> LinkedIn</button>
    <button type="button" onClick={() => share("x")} className="inline-flex min-h-10 items-center justify-center gap-2 border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:border-primary/40 hover:text-primary"><Share2 size={15}/> X / Twitter</button>
  </div>;
}
