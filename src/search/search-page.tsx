"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { type Answer, api } from "@/api/client";
import { explain } from "@/api/explain";
import { COUNTRIES, countryName } from "@/profiles/countries";
import { useCatalog } from "@/profiles/queries";
import { ActingAs } from "@/shell/signed-in";
import { Button } from "@/ui/button";
import { Select, TextField } from "@/ui/field";
import { More } from "@/ui/more";
import { Loading, Notice } from "@/ui/notice";
import { Picker } from "@/ui/picker";
import {
  fromHash,
  go,
  KINDS,
  type Kind,
  NOTHING,
  type Query,
  toHash,
  useHash,
} from "./query";
import { ResultCard } from "./result";

export function SearchPage() {
  return <ActingAs>{(acting) => <Search acting={acting.id} />}</ActingAs>;
}

function Search({ acting }: { acting: string }) {
  const hash = useHash();
  const query = fromHash(hash);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-4xl sm:text-5xl">Search</h1>
      <Ask hash={hash} query={query} />
      {query.q ? <Results acting={acting} query={query} /> : <Ideas />}
    </div>
  );
}

function Ask({ hash, query }: { hash: string; query: Query }) {
  const [draft, setDraft] = useState(query);
  const [shown, setShown] = useState(hash);
  const filters = useRef<HTMLDetailsElement>(null);
  if (hash !== shown) {
    // Somebody went back, or followed a link: the form says what is shown.
    setShown(hash);
    setDraft(query);
  }
  /** Shows something, and leaves alone what somebody is typing. */
  function show(next: Query) {
    // On a phone the results would be far below it.
    if (filters.current) filters.current.open = false;
    go(next);
    setShown(toHash(next));
  }
  const catalog = useCatalog();
  const named = (ids: string[], all: { id: string; name: string }[]) =>
    ids.flatMap((id) => all.find((one) => one.id === id) ?? []);
  const set = (part: Partial<Query>) => setDraft({ ...draft, ...part });
  const chosen =
    draft.instruments.length +
    draft.genres.length +
    (draft.city.trim() ? 1 : 0) +
    (draft.country ? 1 : 0);

  return (
    <search>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.q.trim()) show(draft);
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <TextField
              label="What are you looking for?"
              type="search"
              hint="Say it in your own words, such as: somebody who drums in Noida"
              maxLength={200}
              enterKeyHint="search"
              value={draft.q}
              onChange={(event) => set({ q: event.target.value })}
            />
          </div>
          <Button type="submit" kind="loud" className="mt-[1.875rem]">
            Search
          </Button>
        </div>
        <fieldset>
          <legend className="sr-only">Show</legend>
          <div className="flex flex-wrap gap-2">
            {([null, ...Object.keys(KINDS)] as (Kind | null)[]).map((kind) => (
              <label
                key={kind ?? "all"}
                className="inline-flex min-h-10 items-center border-2 border-ink bg-card px-3 has-checked:bg-mustard has-focus-visible:outline-3 has-focus-visible:outline-teal has-focus-visible:outline-offset-2"
              >
                <input
                  type="radio"
                  name="kind"
                  checked={draft.kind === kind}
                  onChange={() => {
                    set({ kind });
                    if (query.q) show({ ...query, kind }); // what is shown, not what is half typed
                  }}
                  className="sr-only"
                />
                {kind ? KINDS[kind] : "Everything"}
              </label>
            ))}
          </div>
        </fieldset>
        <details ref={filters} className="border-2 border-ink bg-card p-4">
          <summary className="font-medium">
            Only from a place, or with an instrument
            {chosen > 0 && ` (${chosen})`}
          </summary>
          <div className="mt-4 flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="City"
                maxLength={100}
                autoComplete="off"
                value={draft.city}
                onChange={(event) => set({ city: event.target.value })}
              />
              <Select
                label="Country"
                value={draft.country}
                onChange={(event) => set({ country: event.target.value })}
              >
                <option value="">Anywhere</option>
                {COUNTRIES.map((one) => (
                  <option key={one.code} value={one.code}>
                    {one.name}
                  </option>
                ))}
              </Select>
            </div>
            <Picker
              label="Instruments"
              hint="Any of these"
              all={catalog.instruments}
              chosen={named(draft.instruments, catalog.instruments)}
              most={5}
              onAdd={(one) =>
                set({ instruments: [...draft.instruments, one.id] })
              }
              onRemove={(id) =>
                set({
                  instruments: draft.instruments.filter((one) => one !== id),
                })
              }
            />
            <Picker
              label="Genres"
              hint="Any of these"
              all={catalog.genres}
              chosen={named(draft.genres, catalog.genres)}
              most={5}
              onAdd={(one) => set({ genres: [...draft.genres, one.id] })}
              onRemove={(id) =>
                set({ genres: draft.genres.filter((one) => one !== id) })
              }
            />
            <div className="flex flex-wrap gap-4">
              <Button type="submit">Search with these</Button>
              {chosen > 0 && (
                <Button
                  kind="quiet"
                  onClick={() => {
                    set({ ...NOTHING, q: draft.q, kind: draft.kind });
                    if (query.q)
                      show({ ...NOTHING, q: query.q, kind: query.kind });
                  }}
                >
                  Remove these
                </Button>
              )}
            </div>
          </div>
        </details>
      </form>
    </search>
  );
}

const IDEAS = [
  "a drummer in Noida who likes metal",
  "somewhere to rehearse in Tokyo",
  "concerts for children",
  "bands that need a singer",
];

function Ideas() {
  return (
    <section>
      <h2 className="mb-3 text-2xl">For example</h2>
      <ul className="flex flex-col items-start gap-1">
        {IDEAS.map((one) => (
          <li key={one}>
            <Button kind="quiet" onClick={() => go({ ...NOTHING, q: one })}>
              {one}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Understood = Answer<"/v1/search", "get">["understood"];

/** Words of the text that the API took as more than words. */
function understoodAs(found: Understood): string[] {
  return [
    ...found.kinds.map((one) => KINDS[one]),
    ...found.instruments.map((one) => one.name),
    ...found.genres.map((one) => one.name),
    ...(found.city ? [found.city] : []),
    ...(found.country ? [countryName(found.country)] : []),
  ];
}

function Results({ acting, query }: { acting: string; query: Query }) {
  const search = useInfiniteQuery({
    queryKey: ["search", acting, query],
    queryFn: ({ pageParam, signal }) =>
      api("get", "/v1/search", {
        query: {
          q: query.q,
          kind: query.kind ? [query.kind] : undefined,
          instrument_id: query.instruments,
          genre_id: query.genres,
          city: query.city || undefined,
          country: query.country || undefined,
          cursor: pageParam,
        },
        acting,
        signal,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    // A new search costs money. The same one is not asked again just because time passed.
    staleTime: 10 * 60_000,
  });
  const first = search.data?.pages[0];
  const all = search.data?.pages.flatMap((page) => page.items);
  if (search.isPending) return <Loading what="what fits" />;
  if (!all || !first) {
    return (
      <Notice>
        <p className="mb-3">
          {explain(search.error as Error, {
            rate_limited:
              "Those were many searches. Wait a minute, then go on.",
          })}
        </p>
        <Button onClick={() => search.refetch()}>Try again</Button>
      </Notice>
    );
  }
  const understood = understoodAs(first.understood);
  return (
    <section aria-label="Results" className="flex flex-col gap-4">
      <p role="status" className="text-soft text-sm">
        {all.length === 0
          ? "Nothing fits. Try other words, or fewer."
          : "Best first."}
        {understood.length > 0 && ` Understood: ${understood.join(", ")}.`}
        {first.mode === "keyword" &&
          " Only the words were compared this time, not their meaning."}
      </p>
      <ul className="flex flex-col gap-3">
        {all.map((one) => (
          <li key={`${one.kind} ${one.id}`}>
            <ResultCard result={one} />
          </li>
        ))}
      </ul>
      <More
        has={search.hasNextPage}
        loading={search.isFetchingNextPage}
        failed={search.isFetchNextPageError}
        load={search.fetchNextPage}
      />
    </section>
  );
}
