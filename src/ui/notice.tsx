import type { ReactNode } from "react";

/** Something went wrong, or was saved. Read aloud as soon as it appears. */
export function Notice({
  kind = "error",
  children,
}: {
  kind?: "error" | "good";
  children: ReactNode;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`border-2 border-ink border-l-8 bg-card px-4 py-3 ${
        kind === "error" ? "border-l-red" : "border-l-teal"
      }`}
    >
      {children}
    </div>
  );
}

export function Loading({ what }: { what: string }) {
  return (
    <p role="status" className="py-10 text-soft">
      Loading {what} …
    </p>
  );
}
