"use client";

import { type ComponentProps, type ReactNode, useId } from "react";

const BOX =
  "w-full border-2 border-ink bg-card px-3 py-2 min-h-11 placeholder:text-soft aria-invalid:border-red";

type Base = { label: string; hint?: ReactNode; error?: string };

/** A label, its field, what it is for, and what is wrong with it. Said aloud together. */
export function Field({
  label,
  hint,
  error,
  children,
}: Base & {
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
  }) => ReactNode;
}) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children({
        id,
        "aria-describedby": described || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-red-dark">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  ...rest
}: Base & ComponentProps<"input">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => <input {...rest} {...props} className={BOX} />}
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  ...rest
}: Base & ComponentProps<"textarea">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => <textarea rows={4} {...rest} {...props} className={BOX} />}
    </Field>
  );
}

export function Select({
  label,
  hint,
  error,
  ...rest
}: Base & ComponentProps<"select">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => <select {...rest} {...props} className={BOX} />}
    </Field>
  );
}

export function Checkbox({
  label,
  hint,
  ...rest
}: Omit<Base, "error"> & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        type="checkbox"
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 size-5 shrink-0 accent-red"
        {...rest}
      />
      <div>
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-soft">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
