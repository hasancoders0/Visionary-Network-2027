"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
};

export function ScrollReveal({ children, className, stagger = 0 }: ScrollRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(container.querySelectorAll<HTMLElement>("[data-scroll-reveal]"));
    const animations: Animation[] = [];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target as HTMLElement;
        observer.unobserve(item);
        const index = items.indexOf(item);
        animations.push(item.animate(
          [{ opacity: 0.7, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 450, delay: (index % 3) * stagger * 1000, easing: "ease-out" }
        ));
      }
    }, { rootMargin: "0px 0px -5% 0px" });
    items.forEach(item => {
      if (item.getBoundingClientRect().top >= window.innerHeight) observer.observe(item);
    });
    return () => { observer.disconnect(); animations.forEach(animation => animation.cancel()); };
  }, [stagger]);

  return <div ref={containerRef} className={className}>{children}</div>;
}
