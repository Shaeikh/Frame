"use client";

import { useEffect, useRef } from "react";

// The TMDB score as a ring. The ring fills in CSS; the number counts up from
// zero once it is on screen. The server renders the final value, so the figure
// is right with scripting off and under reduced motion.
export function ScoreRing({
  score,
  large = false,
  label,
}: {
  score: number;
  large?: boolean;
  label?: string;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const target = Number(score);

  useEffect(() => {
    const node = ring.current;
    const out = text.current;
    if (!node || !out) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    out.textContent = (0).toFixed(1);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const started = performance.now();
        const duration = 1100;
        const tick = (now: number) => {
          const t = Math.min((now - started) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 4);
          out.textContent = (target * eased).toFixed(1);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      out.textContent = target.toFixed(1);
    };
  }, [target]);

  return (
    <div
      ref={ring}
      className={`score-ring${large ? " score-ring--lg" : ""}`}
      style={{ "--pct": target * 10 } as React.CSSProperties}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <span ref={text}>{target.toFixed(1)}</span>
    </div>
  );
}
