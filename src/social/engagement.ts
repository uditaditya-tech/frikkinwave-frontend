"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { batched } from "@/api/batch";
import { type Answer, api } from "@/api/client";
import { useMe } from "@/shell/me";

export type Engagement = Answer<"/v1/engagement", "get">["items"][number];
export type Kind = "profile" | "post" | "concert" | "news_story";

const loaders = new Map<
  string,
  (target: string) => Promise<Engagement | null>
>();

/** One for each profile you act as, because the answers say what that profile likes. */
function loader(acting: string | undefined) {
  const key = acting ?? "";
  let found = loaders.get(key);
  if (!found) {
    found = batched<Engagement>(50, async (target) => {
      const { items } = await api("get", "/v1/engagement", {
        query: { target },
        acting,
      });
      return new Map(items.map((one) => [one.target, one]));
    });
    loaders.set(key, found);
  }
  return found;
}

/** The profile you act as. Without one, `ask` leads to sign-in or to your first profile. */
export function useActing(): { acting: string | undefined; ask: () => void } {
  const me = useMe();
  const router = useRouter();
  const here = usePathname();
  return {
    acting: me.state === "signed-in" ? me.acting?.id : undefined,
    ask: () => {
      if (me.state === "visitor") {
        router.push(`/sign-in?return_to=${encodeURIComponent(here)}`);
      } else if (me.state === "signed-in") router.push("/new");
    },
  };
}

function useCounts(kind: Kind, id: string, seed?: Engagement | null) {
  const me = useMe();
  const acting = me.state === "signed-in" ? me.acting?.id : undefined;
  const target = `${kind}:${id}`;
  const key = ["engagement", acting ?? null, target];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => loader(acting)(target),
    enabled: me.state !== "unknown",
    initialData: seed ?? undefined,
  });
  return { data, key };
}

/** Likes or follows, shown at once and taken back if the API says no. */
export function useReaction(
  what: "like" | "follow",
  kind: Kind,
  id: string,
  seed?: Engagement | null,
) {
  const queries = useQueryClient();
  const { data, key } = useCounts(kind, id, seed);
  const { acting, ask } = useActing();
  const isOn = Boolean(what === "like" ? data?.liked : data?.followed);

  function show(on: boolean) {
    queries.setQueryData<Engagement | null>(key, (before) => {
      if (!before) return before;
      const [flag, count] =
        what === "like"
          ? (["liked", "like_count"] as const)
          : (["followed", "follower_count"] as const);
      if (before[flag] === on) return before;
      return {
        ...before,
        [flag]: on,
        [count]: Math.max(0, before[count] + (on ? 1 : -1)),
      };
    });
  }

  const changing = useMutation({
    // One after another, so that a quick second press wins.
    scope: { id: `${what}:${kind}:${id}` },
    mutationFn: async (on: boolean) => {
      const method = on ? "put" : "delete";
      const as = { acting: acting as string };
      if (what === "like") {
        const path = {
          target_type: kind as "post" | "concert" | "news_story",
          target_id: id,
        };
        await api(method, "/v1/likes/{target_type}/{target_id}", {
          path,
          ...as,
        });
      } else {
        const path = {
          target_type: kind as "profile" | "concert",
          target_id: id,
        };
        await api(method, "/v1/follows/{target_type}/{target_id}", {
          path,
          ...as,
        });
      }
    },
    onMutate: show,
    onError: (_, on) => show(!on),
  });

  return {
    data,
    isOn,
    error: changing.error,
    press: () => (acting ? changing.mutate(!isOn) : ask()),
  };
}
