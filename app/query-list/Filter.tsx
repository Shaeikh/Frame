"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

// Hides the query cards that do not match the chosen type or the search text.
// The cards are rendered on the server with data-kinds and data-text attributes.
type Item = { kinds: string[]; text: string };

export function Filter({ kinds, items }: { kinds: string[]; items: Item[] }) {
  const [kind, setKind] = useState("All");
  const [text, setText] = useState("");
  const total = items.length;
  const needle = text.trim().toLowerCase();
  const shown = useMemo(
    () =>
      items.filter(
        (item) =>
          (kind === "All" || item.kinds.includes(kind)) && (!needle || item.text.includes(needle))
      ).length,
    [items, kind, needle]
  );

  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-kinds]").forEach((card) => {
      const kindOk = kind === "All" || (card.dataset.kinds ?? "").split(" ").includes(kind);
      const textOk = !needle || (card.dataset.text ?? "").includes(needle);
      card.hidden = !(kindOk && textOk);
    });
    document.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
      section.hidden = section.querySelectorAll("[data-kinds]:not([hidden])").length === 0;
    });
  }, [kind, needle]);

  return (
    <div className={styles.filter}>
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Search by name, table or description"
        aria-label="Search queries"
      />
      <div className={styles.filterKinds} role="group" aria-label="Filter by query type">
        {["All", ...kinds].map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={kind === item}
            className={kind === item ? styles.filterOn : undefined}
            onClick={() => setKind(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {shown} of {total} queries
      </p>
    </div>
  );
}
