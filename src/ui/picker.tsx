"use client";

import { type ReactNode, useId, useState } from "react";

export type Item = { id: string; name: string };
const SHOWN = 8;

/** Accents and capitals do not matter when somebody looks for "bandoneon". */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Chooses several things from a long fixed list, by typing a part of the name. */
export function Picker<T extends Item>({
  label,
  hint,
  error,
  all,
  chosen,
  most,
  onAdd,
  onRemove,
  extra,
}: {
  label: string;
  hint?: string;
  error?: string;
  all: Item[];
  chosen: T[];
  most: number;
  onAdd: (item: Item) => void;
  onRemove: (id: string) => void;
  extra?: (item: T) => ReactNode;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const taken = new Set(chosen.map((one) => one.id));
  const wanted = plain(text.trim());
  const found = wanted
    ? all
        .filter((one) => !taken.has(one.id) && plain(one.name).includes(wanted))
        .sort(
          (a, b) =>
            plain(a.name).indexOf(wanted) - plain(b.name).indexOf(wanted),
        )
        .slice(0, SHOWN)
    : [];
  const isFull = chosen.length >= most;

  function add(item: Item | undefined) {
    if (!item || isFull) return;
    onAdd(item);
    setText("");
    setAt(0);
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1.5 font-medium">{label}</legend>
      {chosen.length > 0 && (
        <ul
          className="flex flex-wrap gap-2"
          aria-label={`Chosen ${label.toLowerCase()}`}
        >
          {chosen.map((one) => (
            <li
              key={one.id}
              className="flex items-stretch border-2 border-ink bg-mustard"
            >
              <span className="self-center px-3 py-1.5 font-medium">
                {one.name}
              </span>
              {extra?.(one)}
              <button
                type="button"
                aria-label={`Remove ${one.name}`}
                onClick={() => onRemove(one.id)}
                className="min-w-10 border-ink border-l-2 hover:bg-card"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input
          role="combobox"
          aria-label={`Add to ${label.toLowerCase()}`}
          aria-expanded={found.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={found.length ? `${id}-${at}` : undefined}
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          value={text}
          readOnly={isFull}
          placeholder={isFull ? `${most} is the most` : "Type to search"}
          onChange={(event) => {
            setText(event.target.value);
            setAt(0);
          }}
          onBlur={() => setText("")}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return; // choosing Japanese letters, not an entry
            if (event.key === "Enter") {
              event.preventDefault(); // never sends the whole form
              add(found[at]);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              if (found.length)
                setAt((at + step + found.length) % found.length);
            } else if (event.key === "Escape") setText("");
          }}
          className="min-h-11 w-full border-2 border-ink bg-card px-3 py-2 placeholder:text-soft"
        />
        <div
          role="listbox"
          id={`${id}-list`}
          aria-label={label}
          hidden={!wanted}
          className="absolute inset-x-0 top-full z-10 -mt-0.5 border-2 border-ink bg-card"
        >
          {found.map((one, index) => (
            <div
              key={one.id}
              id={`${id}-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === at}
              // Before the field loses focus, which would close the list.
              onPointerDown={(event) => {
                event.preventDefault();
                add(one);
              }}
              onPointerMove={() => setAt(index)}
              className="cursor-pointer px-3 py-2.5 aria-selected:bg-mustard"
            >
              {one.name}
            </div>
          ))}
          {wanted && found.length === 0 && (
            <p className="px-3 py-2.5 text-soft">Nothing found</p>
          )}
        </div>
      </div>
      <p
        id={`${id}-hint`}
        className={
          error ? "font-medium text-red-dark text-sm" : "text-sm text-soft"
        }
      >
        {error ?? hint}
      </p>
    </fieldset>
  );
}
