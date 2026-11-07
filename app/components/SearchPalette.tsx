"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { formatScore, formatYear } from "../format";
import { pauseSmoothScroll, resumeSmoothScroll } from "../smooth";
import { Poster } from "./Poster";

type Result = {
  id: number;
  title: string;
  release_year: number | null;
  poster_path: string | null;
  genres: string | null;
  vote_average: number;
};

export const OPEN_SEARCH_EVENT = "frame:open-search";

function highlight(title: string, query: string) {
  if (!query) return title;
  const at = title.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return title;
  return (
    <>
      {title.slice(0, at)}
      <mark className="palette__hit">{title.slice(at, at + query.length)}</mark>
      {title.slice(at + query.length)}
    </>
  );
}

// A command-palette style search. Opens from the header, from Ctrl or Cmd + K,
// or from "/" where the page has no search field of its own. Results arrive as
// you type; arrow keys move, Enter opens, Escape closes.
export function SearchPalette() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [active, setActive] = useState(0);

  const term = query.trim();
  // The last row, when there is a query, opens the full catalogue search.
  const rowCount = results.length + (term ? 1 : 0);

  const openPalette = useCallback(() => {
    const node = dialog.current;
    if (!node || node.open) return;
    node.showModal();
    pauseSmoothScroll();
    setOpen(true);
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  const closePalette = useCallback(() => {
    dialog.current?.close();
  }, []);

  useEffect(() => {
    function onOpenEvent() {
      openPalette();
    }
    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        if (dialog.current?.open) closePalette();
        else openPalette();
        return;
      }
      if (key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const active = document.activeElement;
        const typing =
          active instanceof HTMLElement &&
          (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName));
        // The browse page has its own search field and claims "/" itself.
        if (typing || document.getElementById("q") || dialog.current?.open) return;
        event.preventDefault();
        openPalette();
      }
    }
    window.addEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openPalette, closePalette]);

  // Live results: a short debounce while typing, none for the first load.
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const wait = term ? 180 : 0;
    const timer = window.setTimeout(async () => {
      setStatus("loading");
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("search failed");
        const data = (await response.json()) as { results: Result[] };
        setResults(data.results);
        setActive(0);
        setStatus("ready");
      } catch (error) {
        if ((error as Error).name !== "AbortError") setStatus("error");
      }
    }, wait);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, term]);

  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function go(index: number) {
    const film = results[index];
    closePalette();
    router.push(film ? `/movies/${film.id}` : `/browse?q=${encodeURIComponent(term)}`);
  }

  function onInputKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (rowCount) setActive((index) => (index + 1) % rowCount);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (rowCount) setActive((index) => (index - 1 + rowCount) % rowCount);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (rowCount) go(active);
    }
  }

  return (
    <dialog
      className="palette"
      ref={dialog}
      aria-label="Search the library"
      onClose={() => {
        resumeSmoothScroll();
        setOpen(false);
        setQuery("");
        setResults([]);
        setStatus("loading");
        setActive(0);
      }}
      onClick={(event) => {
        if (event.target === dialog.current) closePalette();
      }}
    >
      <div className="palette__panel">
        <div className="palette__field">
          <svg className="icon palette__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <label className="visually-hidden" htmlFor={`${listId}-input`}>
            Search films
          </label>
          <input
            className="palette__input"
            id={`${listId}-input`}
            ref={input}
            type="text"
            role="combobox"
            aria-expanded={rowCount > 0}
            aria-controls={listId}
            aria-activedescendant={rowCount ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder="Search films by title or description"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <kbd className="kbd kbd--wide" aria-hidden="true">
            Esc
          </kbd>
          <span className="palette__progress" data-on={status === "loading"} aria-hidden="true" />
        </div>

        <div className="palette__body" data-lenis-prevent>
          {status === "error" ? (
            <p className="palette__note">Search is not answering right now. Try again in a moment.</p>
          ) : null}

          {status !== "error" && results.length === 0 && status === "ready" ? (
            <p className="palette__note">
              No films match <strong>{term}</strong>. Try another word, or use the filters on the
              browse page.
            </p>
          ) : null}

          {results.length > 0 ? (
            <>
              <p className="palette__label">{term ? "Films" : "Popular right now"}</p>
              <ul className="palette__list" id={listId} role="listbox" ref={list}>
                {results.map((film, index) => (
                  <li
                    key={film.id}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === active}
                    data-active={index === active}
                    onPointerMove={() => setActive(index)}
                  >
                    <Link
                      className="palette__row"
                      href={`/movies/${film.id}`}
                      tabIndex={-1}
                      onClick={closePalette}
                    >
                      <span className="palette__thumb" aria-hidden="true">
                        <Poster movie={film} sizes="48px" />
                      </span>
                      <span className="palette__text">
                        <span className="palette__title">{highlight(film.title, term)}</span>
                        <span className="palette__meta">
                          {[formatYear(film.release_year), film.genres?.split(", ")[0]]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </span>
                      <span className="palette__score">{formatScore(film.vote_average)}</span>
                    </Link>
                  </li>
                ))}
                {term ? (
                  <li
                    id={`${listId}-${results.length}`}
                    role="option"
                    aria-selected={active === results.length}
                    data-active={active === results.length}
                    onPointerMove={() => setActive(results.length)}
                  >
                    <Link
                      className="palette__all"
                      href={`/browse?q=${encodeURIComponent(term)}`}
                      tabIndex={-1}
                      onClick={closePalette}
                    >
                      See every result for <strong>{term}</strong> in the library
                    </Link>
                  </li>
                ) : null}
              </ul>
            </>
          ) : null}
          <p className="visually-hidden" aria-live="polite">
            {status === "ready" ? `${results.length} films found` : ""}
          </p>
        </div>

        <div className="palette__foot" aria-hidden="true">
          <span>
            <kbd className="kbd kbd--wide">↑</kbd> <kbd className="kbd kbd--wide">↓</kbd> to move
          </span>
          <span>
            <kbd className="kbd kbd--wide">Enter</kbd> to open
          </span>
          <span>
            <kbd className="kbd kbd--wide">Esc</kbd> to close
          </span>
        </div>
      </div>
    </dialog>
  );
}
