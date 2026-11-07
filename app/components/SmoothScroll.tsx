"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { setSmoothScroller } from "../smooth";

// Inertial, eased scrolling for wheel and trackpad input. It scrolls the real
// document, so sticky headers, scroll-driven reveals and anchors all keep
// working. Off under reduced motion, and any element marked data-lenis-prevent
// (menus, the search palette) keeps its own native scrolling.
export function SmoothScroll() {
  const pathname = usePathname();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const instance = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      anchors: true,
    });
    lenis.current = instance;
    setSmoothScroller(instance);

    let frame = requestAnimationFrame(function raf(time) {
      instance.raf(time);
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
      setSmoothScroller(null);
      lenis.current = null;
    };
  }, []);

  // A new page starts at the top, instantly.
  useEffect(() => {
    lenis.current?.scrollTo(0, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
