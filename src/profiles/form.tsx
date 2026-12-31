"use client";

import { type ReactNode, useState } from "react";
import { explain } from "@/api/explain";
import { KINDS } from "@/shell/kinds";
import { Button } from "@/ui/button";
import { Checkbox, Select, TextArea, TextField } from "@/ui/field";
import { Notice } from "@/ui/notice";
import { Picker } from "@/ui/picker";
import { useForm } from "@/ui/use-form";
import { COUNTRIES } from "./countries";
import { check, type Draft, fromApi, type Skill, suggestHandle } from "./draft";
import { useCatalog } from "./queries";

const SKILLS: Skill[] = [
  "beginner",
  "intermediate",
  "advanced",
  "professional",
];
const NAMES = {
  musician: "Your name",
  band: "Band name",
  jampad: "Name",
  venue: "Name",
};

const REFUSED = {
  musician_exists: "You already have a musician profile.",
  musician_required: "Create your musician profile first.",
};

/** One form for creating and for editing. The page decides what saving means. */
export function ProfileForm({
  start,
  isNew,
  save,
  saving,
  error,
  problem,
  onEdit,
}: {
  start: Draft;
  isNew: boolean;
  save: (draft: Draft) => Promise<unknown>;
  saving: boolean;
  error: Error | null;
  /** Said instead of the usual words for an error. */
  problem?: ReactNode;
  onEdit?: () => void;
}) {
  const [ownHandle, setOwnHandle] = useState(!isNew);
  const catalog = useCatalog();
  const { draft, wrong, isWrong, set, props, text, tick } = useForm({
    start,
    check,
    save,
    error,
    onEdit,
    fromApi: (refused) =>
      refused.code === "handle_taken"
        ? { handle: "Somebody else has this one" }
        : fromApi(refused.errors),
  });
  const { kind } = draft;
  const isPlace = kind === "jampad" || kind === "venue";

  return (
    <form {...props} className="flex max-w-xl flex-col gap-6">
      <TextField
        label={NAMES[kind]}
        maxLength={80}
        autoComplete={kind === "musician" ? "name" : "off"}
        {...text("display_name")}
        onChange={(event) => {
          set("display_name", event.target.value);
          if (!ownHandle) set("handle", suggestHandle(event.target.value));
        }}
      />
      <TextField
        label="Handle"
        hint={`The address of this page: @${draft.handle || "your_handle"}`}
        maxLength={30}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        {...text("handle")}
        onChange={(event) => {
          setOwnHandle(true);
          set("handle", event.target.value.toLowerCase());
        }}
      />
      <TextArea
        label="About"
        hint={
          kind === "musician"
            ? "What do you play, and what are you looking for?"
            : undefined
        }
        maxLength={2000}
        {...text("bio")}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="City"
          maxLength={100}
          autoComplete="address-level2"
          {...text("city")}
        />
        <Select label="Country" autoComplete="country" {...text("country")}>
          <option value="">Choose</option>
          {COUNTRIES.map((one) => (
            <option key={one.code} value={one.code}>
              {one.name}
            </option>
          ))}
        </Select>
      </div>

      {kind === "musician" && (
        <>
          <Picker
            label="Instruments"
            hint="How well you play helps bands to choose"
            error={wrong.instruments}
            all={catalog.instruments}
            chosen={draft.instruments}
            most={20}
            onAdd={(item) =>
              set("instruments", [
                ...draft.instruments,
                { ...item, skill: "intermediate" },
              ])
            }
            onRemove={(id) =>
              set(
                "instruments",
                draft.instruments.filter((one) => one.id !== id),
              )
            }
            extra={(one) => (
              <select
                aria-label={`How well you play: ${one.name}`}
                value={one.skill}
                onChange={(event) =>
                  set(
                    "instruments",
                    draft.instruments.map((each) =>
                      each.id === one.id
                        ? { ...each, skill: event.target.value as Skill }
                        : each,
                    ),
                  )
                }
                className="border-ink border-l-2 bg-card px-2"
              >
                {SKILLS.map((skill) => (
                  <option key={skill}>{skill}</option>
                ))}
              </select>
            )}
          />
          <TextField
            label="Years of playing"
            inputMode="numeric"
            hint="You can leave this empty"
            {...text("years")}
          />
        </>
      )}

      <Picker
        label="Genres"
        error={wrong.genres}
        all={catalog.genres}
        chosen={draft.genres}
        most={20}
        onAdd={(item) => set("genres", [...draft.genres, item])}
        onRemove={(id) =>
          set(
            "genres",
            draft.genres.filter((one) => one.id !== id),
          )
        }
      />

      {kind === "band" && (
        <>
          <TextField
            label="Together since"
            type="date"
            hint="You can leave this empty"
            {...text("formed_on")}
          />
          <Checkbox
            label="Musicians may ask to join"
            hint="Any admin can answer them"
            {...tick("accepts_join_requests")}
          />
          <Checkbox label="Show past members" {...tick("show_past_members")} />
        </>
      )}

      {kind === "jampad" && (
        <TextField
          label="Area"
          hint="Everybody sees this, such as Sector 18"
          maxLength={100}
          {...text("area")}
        />
      )}
      {isPlace && (
        <>
          <TextField
            label="Address"
            hint={
              kind === "venue"
                ? "Everybody sees this"
                : "Only you see this, unless you tick the box below"
            }
            maxLength={300}
            autoComplete="street-address"
            {...text("address")}
          />
          {kind === "jampad" && (
            <Checkbox
              label="Show the address to everybody"
              hint="Leave this off if people live there"
              {...tick("is_address_public")}
            />
          )}
          <Position
            {...text("position")}
            onFound={(found) => set("position", found)}
          />
          <TextField
            label="Room for how many people"
            inputMode="numeric"
            hint="You can leave this empty"
            {...text("capacity")}
          />
        </>
      )}
      {kind === "jampad" && (
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            label="Price for an hour"
            inputMode="decimal"
            hint="Leave this empty if it is free, or if you agree on it"
            {...text("rate")}
          />
          <TextField
            label="Currency"
            maxLength={3}
            placeholder="INR"
            {...text("currency")}
            onChange={(event) =>
              set("currency", event.target.value.toUpperCase())
            }
          />
        </div>
      )}

      {isNew && (
        <Checkbox
          label="Tell others about it"
          hint="It appears in the feeds of people nearby"
          {...tick("share")}
        />
      )}
      {(problem || (error && !isWrong)) && (
        <Notice>{problem ?? explain(error as Error, REFUSED)}</Notice>
      )}
      <div>
        <Button type="submit" kind="loud" busy={saving}>
          {saving
            ? "Saving …"
            : isNew
              ? `Create ${KINDS[kind].name.toLowerCase()}`
              : "Save"}
        </Button>
      </div>
    </form>
  );
}

function Position({
  onFound,
  error,
  ...rest
}: {
  onFound: (position: string) => void;
  error?: string;
  name: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
}) {
  const [state, setState] = useState<"idle" | "looking" | "refused">("idle");
  function look() {
    setState("looking");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState("idle");
        onFound(
          `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
        );
      },
      () => setState("refused"),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="w-full">
        <TextField
          label="Position on the map"
          hint="In a map app, hold your finger on the place and copy the two numbers"
          placeholder="28.5702, 77.3261"
          error={error}
          {...rest}
        />
      </div>
      <Button onClick={look} busy={state === "looking"}>
        {state === "looking" ? "Looking …" : "I am there now"}
      </Button>
      {state === "refused" && (
        <p role="alert" className="text-sm">
          Your browser did not say where you are. Type the two numbers instead.
        </p>
      )}
    </div>
  );
}
