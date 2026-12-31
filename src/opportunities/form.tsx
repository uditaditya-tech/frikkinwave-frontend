"use client";

import type { ReactNode } from "react";
import type { Refused } from "@/api/client";
import { explain } from "@/api/explain";
import { Finder } from "@/search/finder";
import { Button } from "@/ui/button";
import { Checkbox, TextArea, TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";
import { useForm } from "@/ui/use-form";
import { check, type Draft, limits, type Type, WORDS } from "./draft";

const FIELDS: Record<string, keyof Draft> = {
  closes_at: "until",
  jampad_id: "place",
};

function fromApi(error: Refused): Partial<Record<keyof Draft, string>> {
  return Object.fromEntries(
    error.errors.map(({ field, message }) => {
      const name = field.split(".")[0];
      return [FIELDS[name] ?? name, message];
    }),
  );
}

export function OpportunityForm({
  type,
  start,
  posted,
  acting,
  save,
  saving,
  error,
  problem,
}: {
  type: Type;
  start: Draft;
  /** When it was posted. Nothing: it is new. */
  posted?: string;
  acting: string;
  save: (draft: Draft) => Promise<unknown>;
  saving: boolean;
  error: Error | null;
  problem?: ReactNode;
}) {
  const { draft, wrong, isWrong, set, props, text, tick } = useForm({
    start,
    check,
    save,
    error,
    fromApi,
  });
  const words = WORDS[type];
  return (
    <form {...props} className="flex max-w-xl flex-col gap-6">
      <TextField
        label={words.title}
        maxLength={120}
        autoComplete="off"
        {...text("title")}
      />
      <TextArea
        label="More about it"
        hint={words.about}
        maxLength={4000}
        {...text("description")}
      />
      <TextField
        label="Open until"
        type="date"
        hint="You can close it earlier"
        {...limits(posted ? Date.parse(posted) : undefined)}
        {...text("until")}
      />
      {type === "jam" && !draft.place && (
        <Finder
          kind="jampad"
          label="Where (you can leave this out)"
          hint="A jam pad you suggest, by name or @handle. This does not book it."
          error={wrong.place}
          acting={acting}
          taken={[]}
          onFound={(place) => set("place", place)}
        />
      )}
      {draft.place && (
        <div className="flex items-stretch self-start border-2 border-ink bg-mustard">
          <span className="self-center px-3 py-1.5 font-medium">
            At {draft.place.display_name}
          </span>
          <button
            type="button"
            aria-label={`Remove ${draft.place.display_name}`}
            onClick={() => set("place", null)}
            className="min-h-11 min-w-11 border-ink border-l-2 hover:bg-card"
          >
            ×
          </button>
        </div>
      )}
      {!posted && (
        <Checkbox
          label="Tell others about it"
          hint="It appears in the feeds of your followers and of people nearby"
          {...tick("share")}
        />
      )}
      {(problem || (error && !isWrong)) && (
        <Notice>
          {problem ??
            explain(error as Error, { closed: "This is closed already." })}
        </Notice>
      )}
      <div>
        <Button type="submit" kind="loud" busy={saving}>
          {saving ? "Saving …" : posted ? "Save" : "Post it"}
        </Button>
      </div>
    </form>
  );
}
