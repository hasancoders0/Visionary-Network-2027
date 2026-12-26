"use client";

import { useEffect } from "react";
import type { HeaderTag } from "@/lib/site/header-code";

const executed = new Set<string>();

export function PublicHeaderScripts({ tags }: { tags: HeaderTag[] }) {
  const serialized = JSON.stringify(tags);
  useEffect(() => {
    const scripts = (JSON.parse(serialized) as HeaderTag[]).filter(tag => tag.tag === "script");
    if (!scripts.length || executed.has(serialized)) return;
    executed.add(serialized);
    async function load() {
      for (const tag of scripts) {
        const element = document.createElement("script");
        for (const [name, value] of Object.entries(tag.attributes)) {
          if (name === "async" || name === "defer") element.setAttribute(name, "");
          else element.setAttribute(name, value);
        }
        if (!("async" in tag.attributes) && !("defer" in tag.attributes)) element.async = false;
        if (tag.content) element.textContent = tag.content;
        const ready = tag.attributes.src && !("async" in tag.attributes)
          ? new Promise<void>(resolve => { element.onload = () => resolve(); element.onerror = () => resolve(); })
          : null;
        document.head.appendChild(element);
        if (ready) await ready;
      }
    }
    void load();
    // Trusted scripts remain active for this document's lifetime.
  }, [serialized]);
  return null;
}
