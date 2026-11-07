"use client";

import { useId, useState, type ReactNode } from "react";

type FilterShellProps = {
  search: ReactNode;
  children: ReactNode;
  activeCount: number;
  defaultOpen: boolean;
};

// The browse form. The search bar is always there and the filters sit in a panel
// the toggle opens and closes. The panel starts open. Custom selects submit the
// form themselves, and without scripting the Search button does the work.
export function FilterShell({ search, children, activeCount, defaultOpen }: FilterShellProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <form className="filters" action="/browse" method="get">
      <div className="filters__bar">
        {search}
        <button
          className="btn btn--secondary filters__toggle"
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 7h16M7 12h10M10 17h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Advanced filters
          {activeCount > 0 ? <span className="filters__count">{activeCount}</span> : null}
          <svg className="icon filters__chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="filters__panel" id={panelId} data-open={open} inert={!open}>
        <div className="filters__inner">
          <div className="filters__grid">{children}</div>
        </div>
      </div>
    </form>
  );
}
