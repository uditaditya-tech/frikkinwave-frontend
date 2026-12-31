"use client";

import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import { api, Refused } from "@/api/client";
import { explain } from "@/api/explain";
import type { Summary } from "@/profiles/names";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/field";

/**
 * Finds a band or a jam pad to put into a form. It asks only when told to, not for every
 * letter: each new search costs money.
 */
export function Finder({
  kind,
  label,
  hint,
  error,
  acting,
  taken,
  onFound,
}: {
  kind: "band" | "jampad";
  label: string;
  hint?: string;
  error?: string;
  acting: string;
  taken: string[];
  onFound: (profile: Summary) => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const looking = useMutation({
    mutationFn: async (words: string): Promise<Summary[]> => {
      if (words.startsWith("@")) {
        const path = { handle: words.slice(1).toLowerCase() };
        try {
          const one = await api("get", "/v1/profiles/by-handle/{handle}", {
            path,
          });
          return one.type === kind ? [one] : [];
        } catch (refused) {
          if (refused instanceof Refused && [400, 404].includes(refused.status))
            return [];
          throw refused;
        }
      }
      const { items } = await api("get", "/v1/search", {
        query: { q: words, kind: [kind], limit: 6 },
        acting,
      });
      if (items.length === 0) return [];
      const found = await api("get", "/v1/profiles", {
        query: { id: items.map((one) => one.id) },
      });
      return found.items;
    },
  });
  const found = looking.data?.filter((one) => !taken.includes(one.id));

  function look() {
    if (text.trim() && !looking.isPending) looking.mutate(text.trim());
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <TextField
            label={label}
            hint={hint ?? "Its name, or its @handle"}
            error={looking.error ? explain(looking.error) : error}
            maxLength={200}
            autoComplete="off"
            value={text}
            aria-controls={`${id}-found`}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing)
                return;
              event.preventDefault(); // looks, and does not send the whole form
              look();
            }}
          />
        </div>
        <Button
          className="mt-[1.875rem]"
          onClick={look}
          busy={looking.isPending}
        >
          Find
        </Button>
      </div>
      <div id={`${id}-found`} aria-live="polite">
        {found?.length === 0 && <p className="text-soft">Nothing found.</p>}
        {found && found.length > 0 && (
          <ul className="border-2 border-ink bg-card">
            {found.map((one) => (
              <li key={one.id}>
                <button
                  type="button"
                  onClick={() => {
                    onFound(one);
                    setText("");
                    looking.reset();
                  }}
                  className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-mustard"
                >
                  <Avatar
                    name={one.display_name}
                    url={one.avatar_url}
                    size="small"
                  />
                  <span className="min-w-0">
                    <span className="font-medium">Add {one.display_name}</span>{" "}
                    <span className="text-soft text-sm">
                      @{one.handle} · {one.city}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
