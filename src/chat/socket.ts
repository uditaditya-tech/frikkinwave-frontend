"use client";

import { type Answer, api } from "@/api/client";
import { keepSession, refreshSession } from "@/api/session";
import { API } from "@/config";

export type Message = Answer<
  "/v1/conversations/{conversation_id}/messages",
  "get"
>["items"][number];
type Frame =
  | { type: "ack"; client_message_id: string; message: Message }
  | { type: "message"; profile_id: string; message: Message }
  | { type: "deleted"; conversation_id: string; seq: number }
  | { type: "error"; client_message_id: string | null; code: string };
export type News =
  | Extract<Frame, { type: "message" | "deleted" }>
  /** Connected, for the first time or again. Anything may have been missed. */
  | { type: "connected" }
  /** The person may run other profiles than before. */
  | { type: "access" };

/** The server said no. Asking again would not help. */
export class NotSent extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const PATIENCE = 8000;
type Waiting = {
  done: (message: Message) => void;
  fail: (error: Error) => void;
};

/** One connection for all profiles of the person. It lives while somebody reads messages. */
export class ChatSocket {
  private socket: WebSocket | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  private isOver = false;
  private readonly waiting = new Map<string, Waiting>();

  constructor(private readonly tell: (news: News) => void) {}

  async open(): Promise<void> {
    await keepSession();
    if (this.isOver) return;
    const socket = new WebSocket(
      `${API.replace(/^http/, "ws")}/v1/chat/socket`,
    );
    this.socket = socket;
    socket.onopen = () => {
      this.failures = 0;
      this.tell({ type: "connected" });
    };
    socket.onmessage = ({ data }) =>
      this.read(JSON.parse(data as string) as Frame);
    socket.onclose = ({ code }) => this.lost(code);
  }

  close(): void {
    this.isOver = true;
    clearTimeout(this.timer);
    this.socket?.close();
    this.giveUp();
  }

  /** Also says that it was read, when the connection is there. */
  isReady(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  /** The saved message. Fails with NotSent, or with any other error if nobody knows. */
  send(
    acting: string,
    conversation: string,
    id: string,
    body: string,
  ): Promise<Message> {
    return new Promise((done, fail) => {
      const timer = setTimeout(
        () => this.settle(id)?.fail(new Error("no answer")),
        PATIENCE,
      );
      const stop =
        <T>(next: (value: T) => void) =>
        (value: T) => {
          clearTimeout(timer);
          next(value);
        };
      this.waiting.set(id, { done: stop(done), fail: stop(fail) });
      this.socket?.send(
        JSON.stringify({
          type: "send",
          acting_profile_id: acting,
          conversation_id: conversation,
          client_message_id: id,
          body,
        }),
      );
    });
  }

  private settle(id: string): Waiting | undefined {
    const found = this.waiting.get(id);
    this.waiting.delete(id);
    return found;
  }

  private giveUp(): void {
    for (const id of [...this.waiting.keys()])
      this.settle(id)?.fail(new Error("closed"));
  }

  private read(frame: Frame): void {
    if (frame.type === "ack")
      this.settle(frame.client_message_id)?.done(frame.message);
    else if (frame.type === "error") {
      if (!frame.client_message_id) return;
      const error =
        frame.code === "try_again"
          ? new Error("try again")
          : new NotSent(frame.code);
      this.settle(frame.client_message_id)?.fail(error);
    } else if (frame.type === "message" || frame.type === "deleted")
      this.tell(frame);
  }

  private async lost(code: number): Promise<void> {
    this.giveUp();
    if (this.isOver) return;
    const failures = this.failures++;
    let wait =
      Math.min(30_000, 1000 * 2 ** failures) * (0.5 + Math.random() / 2);
    if (code === 1001) wait = Math.random() * 30_000; // the server restarts, for everybody
    if (code === 4401 || code === 4403) wait = failures ? wait : 0;
    if (code === 4403) this.tell({ type: "access" });
    // Refused before it opened: perhaps the access token was over after all.
    if (code === 4401 || (code === 1006 && failures > 0))
      await refreshSession();
    if (!this.isOver) this.timer = setTimeout(() => this.open(), wait);
  }
}

/** Over the connection if there is one, otherwise as a request. Never saved twice. */
export async function sendMessage(
  socket: ChatSocket | null,
  acting: string,
  to: { conversation: string; profile: string },
  id: string,
  body: string,
): Promise<Message> {
  if (socket?.isReady()) {
    try {
      return await socket.send(acting, to.conversation, id, body);
    } catch (error) {
      if (error instanceof NotSent) throw error;
      // It may have been saved. With the same ID, the answer is then the same message.
    }
  }
  return api("post", "/v1/messages", {
    body: { to_profile_id: to.profile, client_message_id: id, body },
    acting,
  });
}
