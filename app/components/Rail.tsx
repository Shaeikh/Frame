"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type RailProps = {
  title: string;
  note: string;
  label: string;
  children: ReactNode;
};

// A horizontal shelf. Touch, wheel and arrow keys scroll it natively; the two
// buttons page it, disable at either end and the edges fade only where more
// films wait.
export function Rail({ title, note, label, children }: RailProps) {
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const node = rail.current;
    if (!node) return;
    const start = node.scrollLeft <= 4;
    const end = node.scrollLeft + node.clientWidth >= node.scrollWidth - 4;
    setEdge((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [measure]);

  function page(direction: 1 | -1) {
    const node = rail.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({
      left: direction * node.clientWidth * 0.85,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  return (
    <div className="rail-wrap" data-reveal data-start={edge.start} data-end={edge.end}>
      <div className="section__head">
        <h2>{title}</h2>
        <div className="section__tools">
          <p>{note}</p>
          <div className="rail-ctrl">
            <button
              className="rail-btn"
              type="button"
              aria-label={`Scroll ${label} back`}
              disabled={edge.start}
              onClick={() => page(-1)}
            >
              <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              className="rail-btn"
              type="button"
              aria-label={`Scroll ${label} forward`}
              disabled={edge.end}
              onClick={() => page(1)}
            >
              <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div
        className="rail"
        ref={rail}
        role="list"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
      >
        {children}
      </div>
    </div>
  );
}
