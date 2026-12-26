"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
};

export function ScrollReveal({ children, className, stagger = 0 }: ScrollRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-scroll-reveal]", container);
      items.forEach((item, index) => {
        gsap.fromTo(item, {
          autoAlpha: 0,
          y: 18,
          scale: 0.99,
          transformOrigin: "50% 100%",
        }, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.55,
          delay: (index % 3) * stagger,
          ease: "power3.out",
          scrollTrigger: {
            trigger: item,
            start: "top 90%",
            once: true,
          },
          immediateRender: false,
        });
      });
    }, container);

    return () => media.revert();
  }, []);

  return <div ref={containerRef} className={className}>{children}</div>;
}
