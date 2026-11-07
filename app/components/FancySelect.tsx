"use client";

import { useEffect, useId, useRef, useState } from "react";

type Option = { value: string; label: string };

type Position = { left: number; width: number; top?: number; bottom?: number };

// A styled select that keeps the native contract: a hidden input carries the
// value into the form, the label points at the button, and the menu is a real
// listbox with arrow keys, Home and End, type-ahead, Enter and Escape. Choosing
// a different value submits the surrounding form so filters apply at once.
export function FancySelect({
  id,
  name,
  options,
  defaultValue = "",
}: {
  id: string;
  name: string;
  options: Option[];
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<Position>({ left: 0, width: 0 });
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );
  const selected = options[selectedIndex];

  function openMenu() {
    const node = button.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const need = Math.min(options.length * 44 + 16, 320);
    const below = window.innerHeight - box.bottom;
    const up = below < need && box.top > below;
    setPosition(
      up
        ? { left: box.left, width: box.width, bottom: window.innerHeight - box.top + 8 }
        : { left: box.left, width: box.width, top: box.bottom + 8 },
    );
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    const next = options[index];
    setOpen(false);
    button.current?.focus();
    if (!next || next.value === value) return;
    setValue(next.value);
    if (hidden.current) hidden.current.value = next.value;
    hidden.current?.form?.requestSubmit();
  }

  // Light dismiss: outside press, page scroll or resize closes the menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (button.current?.contains(target) || list.current?.contains(target)) return;
      setOpen(false);
    }
    function onScroll(event: Event) {
      if (list.current && event.target instanceof Node && list.current.contains(event.target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    function onResize() {
      setOpen(false);
    }
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKeyDown(event: React.KeyboardEvent) {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => Math.min(index + 1, last));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        break;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (event.key.length === 1) {
          const letter = event.key.toLowerCase();
          const from = options.findIndex(
            (option, index) => index > active && option.label.toLowerCase().startsWith(letter),
          );
          const wrap = options.findIndex((option) => option.label.toLowerCase().startsWith(letter));
          const match = from >= 0 ? from : wrap;
          if (match >= 0) setActive(match);
        }
    }
  }

  return (
    <div className="fselect">
      <input type="hidden" name={name} value={value} ref={hidden} />
      <button
        className="fselect__btn"
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        ref={button}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className="fselect__value">{selected?.label}</span>
        <svg className="icon fselect__chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <ul
          className="fselect__list"
          data-lenis-prevent
          id={listId}
          role="listbox"
          ref={list}
          data-up={position.bottom !== undefined}
          style={position}
        >
          {options.map((option, index) => (
            <li
              key={option.value || "any"}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === value}
              data-active={index === active}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value ? (
                <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
