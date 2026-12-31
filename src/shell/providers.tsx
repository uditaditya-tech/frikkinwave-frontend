"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Refused } from "@/api/client";
import { useForgetting } from "./me";

function makeClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Only what may work a moment later. Reading twice is harmless, writing may not be.
        retry: (count, error) =>
          count < 3 &&
          error instanceof Refused &&
          (error.status === 0 || error.status >= 502),
        // "Offline" is found out by asking. The browser's own guess is often wrong.
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });
}

function Forgetting({ children }: { children: ReactNode }) {
  useForgetting();
  return children;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(makeClient);
  return (
    <QueryClientProvider client={client}>
      <Forgetting>{children}</Forgetting>
    </QueryClientProvider>
  );
}
