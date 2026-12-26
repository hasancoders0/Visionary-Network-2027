import { publicMetadata } from "@/lib/seo/public-seo";
import { Puzzle, Download, ShieldCheck } from "lucide-react";
import { PublicContentHero } from "@/components/public/public-content-pages";
import extensionManifest from "../../../../extension/manifest.json";

export async function generateMetadata() { return publicMetadata({ path: "/time-tracker-extension", title: "V-Net Time Tracker extension", description: "Download and install the V-Net Time Tracker for Chrome and learn how to track project work." }); }

const installSteps = [
  "Download the ZIP and extract it to a folder you can keep on your computer.",
  "Open chrome://extensions in Chrome and turn on Developer mode.",
  "Select Load unpacked and choose the extracted folder containing manifest.json.",
  "Pin V-Net Time Tracker from Chrome’s Extensions menu, then click its icon to open the side panel.",
  "Sign in with your Visionary Network account and select an assigned project.",
];

export default function TimeTrackerPage() {
  return <main>
    <PublicContentHero eyebrow="Time Tracker" title="V-Net Time Tracker for Chrome" description="Install the extension, select your assigned project, and record work time from Chrome’s side panel." />
    <section className="mx-auto grid max-w-6xl gap-6 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_320px] lg:px-10">
      <div className="rounded-lg border border-border bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3 text-primary"><Puzzle size={20}/><h2 className="font-heading text-xl font-bold text-slate-950">Installation guide</h2></div>
        <ol className="mt-6 space-y-4">{installSteps.map((step, index) => <li key={step} className="flex gap-3 text-sm leading-6 text-slate-700"><span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-blue-50 font-bold text-primary">{index + 1}</span><span>{step}</span></li>)}</ol>
        <h2 className="mt-8 border-t border-slate-200 pt-6 font-heading text-xl font-bold text-slate-950">Track your work</h2>
        <p className="mt-3 text-sm leading-6 text-slate-700">Choose Full Screen or Current Browser under Permission, then turn tracking on. Full Screen opens Chrome’s screen picker. Turn tracking off when finished to save the final work segment. Time is also saved in hourly segments.</p>
        <div className="mt-6 flex gap-3 rounded-md bg-slate-50 p-4 text-sm leading-6 text-slate-600"><ShieldCheck size={20} className="shrink-0 text-primary"/><p>The tracker captures screenshots at random intervals of 10–20 minutes while tracking. Current Browser requires access to the active website and cannot capture protected Chrome pages. Review your organization’s screenshot policy before starting.</p></div>
      </div>
      <aside className="h-fit rounded-lg border border-border bg-white p-6">
        <h2 className="font-heading text-lg font-bold text-slate-950">Download extension</h2>
        <p className="mt-3 inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-primary">Latest version · v{extensionManifest.version}</p>
        <p className="mt-2 text-sm leading-6 text-slate-600">Chrome extension ZIP. Extract it before using Load unpacked.</p>
        <a href="/downloads/vnet-time-tracker.zip" download className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"><Download size={16}/>Download ZIP</a>
        <p className="mt-3 text-xs text-slate-500">Requires Chrome 114 or newer.</p>
      </aside>
    </section>
  </main>;
}
