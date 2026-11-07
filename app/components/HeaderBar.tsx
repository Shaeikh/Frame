"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logOutAction } from "../actions";
import type { CurrentUser } from "../auth";
import { Logo } from "./Logo";
import { OPEN_SEARCH_EVENT } from "./SearchPalette";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse" },
  { href: "/for-you", label: "For You" },
  { href: "/watchlist", label: "Watchlist" },
];

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/browse") {
    return pathname.startsWith("/browse") || pathname.startsWith("/movies");
  }
  return pathname.startsWith(href);
}

export function HeaderBar({ user }: { user: CurrentUser | null }) {
  const pathname = usePathname();
  // The menu is open for the page it was opened on, so navigating closes it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean | ((value: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(open) : next;
    setOpenPath(value ? pathname : null);
  };
  const nav = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  // The bar's surface and its hiding are page-level states, so they live on the
  // root element where the sticky header (outside this component) can read them.
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      root.dataset.navScrolled = String(y > 12);
      // Slides away while reading down, returns the moment the user scrolls up.
      if (y > 480 && y > last + 14) root.dataset.navHidden = "true";
      else if (y < last - 10 || y <= 480) root.dataset.navHidden = "false";
      if (Math.abs(y - last) > 6) last = y;
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      delete root.dataset.navScrolled;
      delete root.dataset.navHidden;
    };
  }, []);

  // One underline slides to the hovered or focused link and rests on the current page.
  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const trackBox = box;

    function current(): HTMLElement | null {
      return trackBox.querySelector<HTMLElement>('[aria-current="page"]');
    }
    function moveTo(el: HTMLElement | null) {
      if (!el) {
        trackBox.style.setProperty("--ind-o", "0");
        return;
      }
      trackBox.style.setProperty("--ind-x", `${el.offsetLeft}px`);
      trackBox.style.setProperty("--ind-w", String(el.offsetWidth));
      trackBox.style.setProperty("--ind-o", "1");
    }
    function onOver(event: Event) {
      const link = (event.target as HTMLElement).closest<HTMLElement>("a");
      if (link) moveTo(link);
    }
    function onOut() {
      moveTo(current());
    }
    moveTo(current());
    document.fonts?.ready.then(() => moveTo(current()));
    const onResize = () => moveTo(current());
    trackBox.addEventListener("pointerover", onOver);
    trackBox.addEventListener("focusin", onOver);
    trackBox.addEventListener("pointerleave", onOut);
    trackBox.addEventListener("focusout", onOut);
    window.addEventListener("resize", onResize);
    return () => {
      trackBox.removeEventListener("pointerover", onOver);
      trackBox.removeEventListener("focusin", onOver);
      trackBox.removeEventListener("pointerleave", onOut);
      trackBox.removeEventListener("focusout", onOut);
      window.removeEventListener("resize", onResize);
    };
  }, [pathname]);

  // Light dismiss for the mobile menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (nav.current && !nav.current.contains(event.target as Node)) setOpenPath(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenPath(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const links = LINKS.map((link) => (
    <Link
      key={link.href}
      href={link.href}
      className="nav-link"
      aria-current={isCurrent(pathname, link.href) ? "page" : undefined}
      onClick={() => setOpen(false)}
    >
      {link.label}
    </Link>
  ));

  return (
    <nav className="nav-pill" aria-label="Main" ref={nav}>
      <Link className="wordmark" href="/" aria-label="Frame, home">
        <Logo />
      </Link>

      <div className="nav-links" ref={track}>
        {links}
        <span className="nav-indicator" aria-hidden="true" />
      </div>

      <div className="nav-account">
        <Link
          className="icon-btn"
          href="/browse"
          aria-label="Search the library"
          aria-keyshortcuts="Control+K Meta+K"
          onClick={(event) => {
            event.preventDefault();
            window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
          }}
        >
          <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </Link>
        {user ? (
          <>
            <span className="avatar" aria-hidden="true">
              {user.display_name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="nav-user">{user.display_name}</span>
            <form action={logOutAction}>
              <button className="btn btn--quiet btn--small" type="submit">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link className="btn btn--quiet btn--small" href="/login">
              Sign in
            </Link>
            <Link className="btn btn--primary btn--small" href="/signup">
              Create account
            </Link>
          </>
        )}
      </div>

      <button
        className="nav-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ) : (
          <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        )}
      </button>

      {open ? (
        <div className="mobile-panel" id="mobile-menu">
          {links}
          <Link
            className="nav-link"
            href="/browse"
            onClick={(event) => {
              event.preventDefault();
              setOpen(false);
              window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
            }}
          >
            Search
          </Link>
          <div className="mobile-panel__account">
            {user ? (
              <form action={logOutAction}>
                <button className="btn btn--secondary btn--small" type="submit">
                  Sign out of {user.display_name}
                </button>
              </form>
            ) : (
              <>
                <Link className="nav-link" href="/login" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
                <Link className="nav-link" href="/signup" onClick={() => setOpen(false)}>
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
