import type Lenis from "lenis";

// The one smooth-scroll instance, shared by whatever needs to drive the page:
// the back-to-top button, the search palette (which pauses scrolling while it is
// open) and the controller that creates it. With reduced motion there is no
// instance and everything falls back to native scrolling.
let instance: Lenis | null = null;

export function setSmoothScroller(next: Lenis | null) {
  instance = next;
}

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { duration: 1.2 });
  else window.scrollTo({ top: 0, behavior: "auto" });
}

export function pauseSmoothScroll() {
  instance?.stop();
}

export function resumeSmoothScroll() {
  instance?.start();
}
