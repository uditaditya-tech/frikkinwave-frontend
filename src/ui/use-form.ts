"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Refused } from "@/api/client";

type Wrong<T> = Partial<Record<keyof T, string>>;
type Change = { target: { value: string } };
type Named<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T];

/** What every form needs: the draft, what is wrong with it, and sending it only once. */
export function useForm<T extends object>({
  start,
  check,
  save,
  error,
  fromApi,
  onEdit,
}: {
  start: T;
  /** What can be seen to be wrong before asking the API, which checks everything again. */
  check: (draft: T) => Wrong<T>;
  save: (draft: T) => Promise<unknown>;
  error: Error | null;
  /** Which fields an answer of the API is about. */
  fromApi: (error: Refused) => Wrong<T>;
  onEdit?: () => void;
}) {
  const [draft, setDraft] = useState(start);
  const [wrong, setWrong] = useState<Wrong<T>>({});
  const ref = useRef<HTMLFormElement>(null);
  const isSending = useRef(false);
  const read = useRef(fromApi);

  function set<K extends keyof T>(name: K, value: T[K]) {
    setDraft((before) => ({ ...before, [name]: value }));
    onEdit?.();
    setWrong((before) => ({ ...before, [name]: undefined }));
  }

  useEffect(() => {
    if (error instanceof Refused) setWrong(read.current(error));
  }, [error]);

  // To the first field that needs attention, so nobody has to look for it.
  const isWrong = Object.values(wrong).some(Boolean);
  useEffect(() => {
    if (Object.values(wrong).some(Boolean)) {
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [wrong]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    // The button turns off a moment after the click, and a second click can be faster.
    if (isSending.current) return;
    const found = check(draft);
    setWrong(found);
    if (Object.values(found).some(Boolean)) return;
    isSending.current = true;
    await save(draft).catch(() => {}); // `error` says what went wrong
    isSending.current = false;
  }

  return {
    draft,
    wrong,
    isWrong,
    set,
    props: { ref, onSubmit, noValidate: true },
    text: (name: Named<T, string>) => ({
      name: String(name),
      value: String(draft[name]),
      error: wrong[name],
      onChange: (event: Change) => set(name, event.target.value as never),
    }),
    tick: (name: Named<T, boolean>) => ({
      name: String(name),
      checked: Boolean(draft[name]),
      onChange: (event: { target: { checked: boolean } }) =>
        set(name, event.target.checked as never),
    }),
  };
}

/** For fields that have the same name here and in the API. */
export function sameNames<T>(error: Refused): Wrong<T> {
  return Object.fromEntries(
    error.errors.map(({ field, message }) => [field.split(".")[0], message]),
  ) as Wrong<T>;
}
