import { Button } from "./button";

/** Somebody else saved first. Nothing is overwritten. */
export function Stale({
  what,
  load,
  loading,
  failed,
}: {
  what: string;
  load: () => void;
  loading: boolean;
  failed: boolean;
}) {
  return (
    <>
      <p className="mb-3">
        Somebody changed this {what} while you were editing, so nothing was
        saved. Load their version, then make your changes again.
      </p>
      <Button onClick={load} busy={loading}>
        Load their version
      </Button>
      {failed && <p className="mt-3">That did not work. Try again.</p>}
    </>
  );
}
