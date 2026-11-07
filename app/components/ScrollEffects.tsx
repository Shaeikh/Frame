"use client";

import { useEffect, useRef } from "react";
import { scrollToTop } from "../smooth";

// The back-to-top button: a ring that fills as the page is read. Scroll reveals
// are pure CSS (see [data-reveal] in globals.css), so nothing here touches the
// page's markup. Without scripting the button never appears.
export function ScrollEffects() {
  const toTop = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;

    // ---------------------------------------------------------------- scroll
    let scrollFrame = 0;
    function onScroll() {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const button = toTop.current;
        if (!button) return;
        const y = window.scrollY;
        const max = Math.max(root.scrollHeight - window.innerHeight, 1);
        button.style.setProperty("--p", String(Math.min(y / max, 1)));
        button.dataset.show = String(y > 640);
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function backToTop() {
    scrollToTop();
  }

  return (
    <button
      ref={toTop}
      className="to-top"
      type="button"
      data-show="false"
      aria-label="Back to top"
      onClick={backToTop}
    >
      <svg className="to-top__ring" viewBox="0 0 44 44" aria-hidden="true">
        <path
          className="to-top__track"
          d="M22 2h10a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H12A10 10 0 0 1 2 32V12A10 10 0 0 1 12 2z"
        />
        <path
          className="to-top__fill"
          pathLength="1"
          d="M22 2h10a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H12A10 10 0 0 1 2 32V12A10 10 0 0 1 12 2z"
        />
      </svg>
      <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m6 14 6-6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
