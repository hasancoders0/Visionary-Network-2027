"use client";

import { useEffect } from "react";

export function ButtonClickFeedback() {
  useEffect(() => {
    const selector = "button, a[href], select, summary, [data-click-feedback], [role='button'], [role='menuitem'], [role='option'], [role='tab'], [role='switch'], input[type='checkbox'], input[type='radio'], input[type='submit'], input[type='button']";
    function animateClick(event: MouseEvent | KeyboardEvent) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest(selector);
      const button = interactive?.hasAttribute("data-row-link") ? interactive.closest("[data-click-feedback]") : interactive;
      if (!(button instanceof HTMLElement) || button.matches(":disabled, [aria-disabled='true']")) return;
      const rect = button.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pointer = event instanceof MouseEvent && event.detail > 0;
      const x = pointer ? event.clientX : rect.left + rect.width / 2;
      const y = pointer ? event.clientY : rect.top + rect.height / 2;
      const clip = document.createElement("span");
      Object.assign(clip.style, {
        position: "fixed", left: rect.left + "px", top: rect.top + "px",
        width: rect.width + "px", height: rect.height + "px",
        borderRadius: getComputedStyle(button).borderRadius, overflow: "hidden",
        pointerEvents: "none", zIndex: "9999"
      });
      clip.setAttribute("aria-hidden", "true");
      const ring = document.createElement("span");
      Object.assign(ring.style, {
        position: "absolute", left: x - rect.left + "px", top: y - rect.top + "px", width: "20px", height: "20px",
        border: "2px solid rgba(37, 99, 235, .65)", borderRadius: "50%",
        background: "rgba(96, 165, 250, .18)", pointerEvents: "none", zIndex: "9999"
      });
      ring.setAttribute("aria-hidden", "true");
      clip.appendChild(ring);
      (button.closest("dialog[open]") || document.body).appendChild(clip);
      const animation = ring.animate([
        { transform: "translate(-50%, -50%) scale(.5)", opacity: 1 },
        { transform: "translate(-50%, -50%) scale(3)", opacity: 0 }
      ], { duration: 400, easing: "ease-out" });
      animation.finished.then(() => clip.remove(), () => clip.remove());
    }
    function onClick(event: MouseEvent) {
      // Native selects open on pointer down. Keyboard activation still uses click.
      if (event.detail && event.target instanceof Element && event.target.closest("select")) return;
      animateClick(event);
    }
    function onPointerDown(event: PointerEvent) {
      if (event.button === 0 && event.target instanceof Element && event.target.closest("select")) animateClick(event);
    }
    function onKeyDown(event: KeyboardEvent) {
      if ((event.key === "Enter" || event.key === " ") && event.target instanceof HTMLElement && event.target.matches("[data-click-feedback]")) animateClick(event);
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);
  return null;
}
