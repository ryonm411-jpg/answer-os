"use client";

import { useEffect } from "react";

/**
 * Staggered entrance for `.landing-reveal` elements as they scroll into view.
 * Content is only hidden once this script has run (`html.landing-motion`),
 * so the page reads fine without JavaScript or with reduced motion.
 */
export function LandingReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const root = document.documentElement;
    const items = Array.from(document.querySelectorAll<HTMLElement>(".landing-reveal"));

    // Anything already on screen stays visible: no flash on first paint
    const fold = window.innerHeight;
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < fold) el.classList.add("is-visible");
    });
    root.classList.add("landing-motion");

    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries.filter((e) => e.isIntersecting);
        entering.forEach((entry, i) => {
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;
          el.classList.add("is-visible");
          observer.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );

    items.forEach((el) => {
      if (!el.classList.contains("is-visible")) observer.observe(el);
    });

    return () => {
      observer.disconnect();
      root.classList.remove("landing-motion");
    };
  }, []);

  return null;
}
