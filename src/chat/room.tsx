"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
} from "react";
import { add, boxKey, markDeleted } from "./queries";
import { ChatSocket } from "./socket";

const Socket = createContext<RefObject<ChatSocket | null>>({ current: null });

export function useSocket() {
  return useContext(Socket);
}

/** Holds the connection while somebody is in their messages. */
export function Room({ children }: { children: ReactNode }) {
  const queries = useQueryClient();
  const socket = useRef<ChatSocket | null>(null);
  useEffect(() => {
    const one = new ChatSocket((news) => {
      if (news.type === "message") {
        add(queries, news.profile_id, news.message);
        queries.invalidateQueries({ queryKey: boxKey(news.profile_id) });
      } else if (news.type === "deleted") {
        markDeleted(queries, news.conversation_id, news.seq);
        queries.invalidateQueries({ queryKey: ["conversations"] });
      } else {
        if (news.type === "access")
          queries.invalidateQueries({ queryKey: ["my-profiles"] });
        queries.invalidateQueries({ queryKey: ["conversations"] });
        queries.invalidateQueries({ queryKey: ["messages"] });
      }
    });
    socket.current = one;
    one.open();
    return () => {
      one.close();
      socket.current = null;
    };
  }, [queries]);
  return <Socket value={socket}>{children}</Socket>;
}
