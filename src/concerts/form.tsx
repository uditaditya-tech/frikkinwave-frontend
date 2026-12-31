"use client";

import type { ReactNode } from "react";
import type { Refused } from "@/api/client";
import { explain } from "@/api/explain";
import { Finder } from "@/search/finder";
import { Button } from "@/ui/button";
import { Checkbox, Select, TextArea, TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";
import { useForm } from "@/ui/use-form";
import { HERE } from "@/ui/when";
import { check, type Draft } from "./draft";

const ZONES = [...new Set([HERE, ...Intl.supportedValuesOf("timeZone")])];
const FIELDS: Record<string, keyof Draft> = {
  starts_at: "starts",
  time_zone: "zone",
  performer_band_ids: "bands",
};

function fromApi(error: Refused): Partial<Record<keyof Draft, string>> {
  if (error.code === "band_not_allowed") {
    return { bands: "One of these bands can’t be added." };
  }
  if (error.code === "band_withdrew") {
    return { bands: "One of these bands took itself off this concert." };
  }
  return Object.fromEntries(
    error.errors.map(({ field, message }) => {
      const name = field.split(".")[0];
      return [FIELDS[name] ?? name, message];
    }),
  );
}

export function ConcertForm({
  start,
  isNew,
  acting,
  save,
  saving,
  error,
  problem,
}: {
  start: Draft;
  isNew: boolean;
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
  return (
    <form {...props} className="flex max-w-xl flex-col gap-6">
      <TextField
        label="Name of the concert"
        maxLength={120}
        autoComplete="off"
        {...text("title")}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Starts" type="datetime-local" {...text("starts")} />
        <Select
          label="Time zone"
          hint="Of the place, not of the reader"
          {...text("zone")}
        >
          {ZONES.map((one) => (
            <option key={one} value={one}>
              {one.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-3">
        {draft.bands.length > 0 && (
          <ol aria-label="Line-up" className="flex flex-col gap-2">
            {draft.bands.map((one) => (
              <li
                key={one.id}
                className="flex items-stretch border-2 border-ink bg-mustard"
              >
                <span className="flex-1 self-center px-3 py-1.5 font-medium">
                  {one.display_name}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${one.display_name}`}
                  onClick={() =>
                    set(
                      "bands",
                      draft.bands.filter((each) => each !== one),
                    )
                  }
                  className="min-h-11 min-w-11 border-ink border-l-2 hover:bg-card"
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
        )}
        <Finder
          kind="band"
          label="Bands, in the order they play"
          error={wrong.bands}
          acting={acting}
          taken={draft.bands.map((one) => one.id)}
          onFound={(band) => set("bands", [...draft.bands, band])}
        />
        <p className="text-soft text-sm">
          The bands are told, and can take themselves off. You can add them
          later too.
        </p>
      </div>
      <TextArea
        label="About"
        hint="Tickets, doors, how to get there"
        maxLength={4000}
        {...text("description")}
      />
      {isNew && (
        <Checkbox
          label="Tell others about it"
          hint="It appears in the feeds of your followers, theirs, and people nearby"
          {...tick("share")}
        />
      )}
      {(problem || (error && !isWrong)) && (
        <Notice>{problem ?? explain(error as Error)}</Notice>
      )}
      <div>
        <Button type="submit" kind="loud" busy={saving}>
          {saving ? "Saving …" : isNew ? "Announce it" : "Save"}
        </Button>
      </div>
    </form>
  );
}
