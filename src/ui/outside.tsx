import type { ReactNode } from "react";

/** A link that somebody else wrote. Only to https:, and the other site learns nothing of us. */
export function Outside({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  if (!href.startsWith("https://")) return <span>{children}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="underline underline-offset-4 hover:decoration-2"
    >
      {children}
      <span className="sr-only"> (opens another site)</span>
    </a>
  );
}
