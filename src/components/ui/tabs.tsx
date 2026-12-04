"use client";

import { useId, useState, type ReactNode } from "react";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

export function Tabs({ items, label }: { items: TabItem[]; label: string }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const instanceId = useId();
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  function moveFocus(currentIndex: number, key: string) {
    if (!items.length) return;
    const nextIndex = key === "Home" ? 0 : key === "End" ? items.length - 1 : (currentIndex + (key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    const nextItem = items[nextIndex];
    setActiveId(nextItem.id);
    document.getElementById(`${instanceId}-${nextItem.id}`)?.focus();
  }

  if (!activeItem) return null;

  return <div>
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-slate-200">
      {items.map((item, index) => <button
        key={item.id}
        id={`${instanceId}-${item.id}`}
        type="button"
        role="tab"
        aria-selected={activeItem.id === item.id}
        aria-controls={`${instanceId}-panel`}
        tabIndex={activeItem.id === item.id ? 0 : -1}
        onClick={() => setActiveId(item.id)}
        onKeyDown={(event) => {
          if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            moveFocus(index, event.key);
          }
        }}
        className={`relative -mb-px min-h-10 px-3 text-xs font-semibold transition ${activeItem.id === item.id ? "border-b-2 border-primary text-primary" : "text-slate-500 hover:text-slate-800"}`}
      >{item.label}</button>)}
    </div>
    <div id={`${instanceId}-panel`} role="tabpanel" aria-labelledby={`${instanceId}-${activeItem.id}`} tabIndex={0} className="pt-4 outline-none">
      {activeItem.content}
    </div>
  </div>;
}
