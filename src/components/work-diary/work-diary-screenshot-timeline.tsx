"use client";

import { useRef } from "react";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkDiaryScreenshot } from "@/components/work-diary/types";

export function WorkDiaryScreenshotTimeline({ screenshots }: { screenshots: WorkDiaryScreenshot[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function moveTimeline(direction: -1 | 1) {
    scrollRef.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  }

  return <section aria-labelledby="work-diary-screenshot-title" className="border-b border-slate-100 pb-5">
    <div className="flex items-center justify-between gap-3">
      <h5 id="work-diary-screenshot-title" className="flex items-center gap-2 text-xs font-bold text-slate-900"><Camera size={14} className="text-primary" />Screenshot timeline</h5>
      {screenshots.length > 1 && <div className="flex items-center gap-1">
        <button type="button" aria-label="Scroll screenshots left" onClick={() => moveTimeline(-1)} className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-primary"><ChevronLeft size={16} /></button>
        <button type="button" aria-label="Scroll screenshots right" onClick={() => moveTimeline(1)} className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-primary"><ChevronRight size={16} /></button>
      </div>}
    </div>
    {screenshots.length ? <div ref={scrollRef} className="hide-scrollbar mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1">
      {[...screenshots].sort((left, right) => (right.capturedAt ?? right.time).localeCompare(left.capturedAt ?? left.time)).map((shot, index) => <article key={`${shot.capturedAt ?? shot.time}-${index}`} className="w-48 shrink-0 snap-start sm:w-56">
        {shot.imageUrl ? <a href={shot.imageUrl} target="_blank" rel="noreferrer" aria-label={`Open screenshot captured at ${shot.time}`} className="block overflow-hidden rounded-md border border-slate-200 bg-slate-50">
          <img src={shot.imageUrl} alt={`Work screenshot captured at ${shot.time}`} loading="lazy" className="aspect-[16/10] w-full object-contain" />
        </a> : <div className="flex aspect-[16/10] items-center justify-center rounded-md bg-slate-100 text-xs text-slate-400">Screenshot unavailable</div>}
        <p className="mt-2 text-xs font-bold tabular-nums text-slate-800">{shot.time}</p>
      </article>)}
    </div> : <p className="mt-3 rounded-md bg-slate-50 px-4 py-5 text-xs text-slate-500">No screenshots captured for this day.</p>}
  </section>;
}
