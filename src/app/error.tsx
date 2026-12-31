"use client";

import { Button } from "@/ui/button";

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-5xl">A string broke</h1>
      <p>This page stopped working. What you saved before is safe.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
