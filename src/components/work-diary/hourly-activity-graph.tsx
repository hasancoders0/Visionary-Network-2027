import type { WorkDiaryHourlyActivity } from "@/components/work-diary/types";

const WIDTH = 760;
const HEIGHT = 248;
const PADDING = { left: 38, right: 12, top: 14, bottom: 30 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;

function pointsFor(values: number[], total: number) {
  if (!total) return "";
  return values.map((value, index) => {
    const x = total === 1 ? PADDING.left + PLOT_WIDTH / 2 : PADDING.left + index * (PLOT_WIDTH / (total - 1));
    const y = PADDING.top + (100 - value) / 100 * PLOT_HEIGHT;
    return `${x},${y}`;
  }).join(" ");
}

export function HourlyActivityGraph({ activity }: { activity: WorkDiaryHourlyActivity[] }) {
  const overallActivity = activity.map((item) => ({ ...item, overallPercent: Math.round((item.keyboardPercent + item.mousePercent) / 2) }));
  return <section aria-labelledby="hourly-activity-title" className="border-b border-slate-100 pb-5">
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div><h5 id="hourly-activity-title" className="text-xs font-bold text-slate-900">Activity</h5><p className="mt-1 text-[10px] text-slate-500">Hourly activity rate · demo data</p></div>
    </div>
    {activity.length ? <div className="mt-3 w-full overflow-hidden">
      <svg role="img" aria-label="Demo overall activity rate by hour" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="h-56 w-full overflow-visible">
        {[0, 25, 50, 75, 100].map((value) => {
          const y = PADDING.top + (100 - value) / 100 * PLOT_HEIGHT;
          return <g key={value}><line x1={PADDING.left} y1={y} x2={WIDTH - PADDING.right} y2={y} stroke="#e2e8f0" strokeDasharray="3 5"/><text x={PADDING.left - 9} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="9">{value}%</text></g>;
        })}
        <polyline points={pointsFor(overallActivity.map((item) => item.overallPercent), overallActivity.length)} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {overallActivity.map((item, index) => {
          const x = activity.length === 1 ? PADDING.left + PLOT_WIDTH / 2 : PADDING.left + index * (PLOT_WIDTH / (activity.length - 1));
          const y = PADDING.top + (100 - item.overallPercent) / 100 * PLOT_HEIGHT;
          return <g key={`${item.hour}-${index}`}><circle cx={x} cy={y} r="3.5" fill="#3b82f6" stroke="white" strokeWidth="1.5"/><text x={x} y={HEIGHT - 8} textAnchor="middle" fill="#64748b" fontSize="9">{item.hour}</text></g>;
        })}
      </svg>
    </div> : <p className="mt-3 rounded-md bg-slate-50 px-4 py-5 text-xs text-slate-500">No hourly activity sampled for this day.</p>}
  </section>;
}
