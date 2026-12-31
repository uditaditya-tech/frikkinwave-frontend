import Link from "next/link";
import type { ComponentProps } from "react";

const SHAPE =
  "inline-flex min-h-11 items-center justify-center gap-2 border-2 py-2 font-medium " +
  "transition-[box-shadow,translate] duration-100 aria-disabled:opacity-60";
const LIFTS =
  "border-ink px-5 not-aria-disabled:hover:-translate-0.5 not-aria-disabled:hover:shadow-print";
const KINDS = {
  loud: `${LIFTS} bg-red text-card`,
  plain: `${LIFTS} bg-card text-ink`,
  /** For what few people need. */
  quiet: "border-transparent underline underline-offset-4 hover:decoration-2",
};
type Kind = keyof typeof KINDS;

export function Button({
  kind = "plain",
  busy = false,
  className = "",
  children,
  onClick,
  ...rest
}: ComponentProps<"button"> & { kind?: Kind; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      // Not disabled: that would drop the keyboard's place on the page.
      aria-disabled={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      className={`${SHAPE} ${KINDS[kind]} ${className}`}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  kind = "plain",
  className = "",
  ...rest
}: ComponentProps<typeof Link> & { kind?: Kind }) {
  return <Link {...rest} className={`${SHAPE} ${KINDS[kind]} ${className}`} />;
}
