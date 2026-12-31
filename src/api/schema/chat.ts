// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/chat/socket": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Open the WebSocket
         * @description One socket covers every profile the user runs. Frames are JSON: the
         *     browser sends ClientFrame and receives ServerFrame. An Origin other than
         *     the web app is refused, because cookies are sent with cross-site sockets
         *     too.
         *
         *     A socket never outlives the access token that opened it. Close codes:
         *
         *     | Code | Meaning | The browser should |
         *     | --- | --- | --- |
         *     | 4401 | Access token expired | Refresh, then reconnect |
         *     | 4403 | The user's access to a band changed | Reconnect |
         *     | 1001 | The server is restarting, or messages may have been missed | Reconnect after a random 0 to 30 seconds |
         *
         *     After reconnecting, fetch what was missed with after_seq.
         */
        get: operations["openChatSocket"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/conversations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listConversations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send a message, including the first one to someone
         * @description The same as a send frame, for starting a conversation and for when the socket is down. One person can send 30 messages a minute and write to 20 new people a day.
         */
        post: operations["sendMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/conversations/{conversation_id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                conversation_id: components["parameters"]["ConversationId"];
            };
            cookie?: never;
        };
        /** @description Send before_seq to scroll back, after_seq to catch up, or neither for the newest. Sending both returns 400. */
        get: operations["listMessages"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/conversations/{conversation_id}/messages/{seq}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                conversation_id: components["parameters"]["ConversationId"];
                seq: number;
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete a message your side sent, for everyone
         * @description It stays as "message deleted". Repeating is harmless.
         */
        delete: operations["deleteMessage"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/conversations/{conversation_id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                conversation_id: components["parameters"]["ConversationId"];
            };
            cookie?: never;
        };
        get?: never;
        /**
         * Say how far this user has read
         * @description Never moves backwards. The other side is not told.
         */
        put: operations["markRead"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/conversations/{conversation_id}/{answer}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                conversation_id: components["parameters"]["ConversationId"];
                answer: "accept" | "decline";
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Answer a first message. Replying also accepts. */
        post: operations["answerConversation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Format: int64 */
        Seq: number;
        Body: string;
        /** @description New for each message, the same for each retry. */
        ClientMessageId: components["schemas"]["Id"];
        Message: {
            conversation_id: components["schemas"]["Id"];
            seq: components["schemas"]["Seq"];
            sender_profile_id: components["schemas"]["Id"];
            /** @description False when another admin of the same band wrote it. */
            sent_by_me: boolean;
            /** @description Empty when deleted. */
            body: string;
            deleted: boolean;
            /** Format: date-time */
            created_at: string;
        };
        Conversation: {
            id: components["schemas"]["Id"];
            /** @description Null when that profile no longer exists. */
            other_profile: components["schemas"]["ProfileSummary"] | null;
            /**
             * @description The requester sees requested after a decline.
             * @enum {unknown}
             */
            status: "requested" | "accepted" | "declined";
            last_message: components["schemas"]["Message"];
            unread_count: number;
            /** @description Only for accepted conversations, otherwise false. */
            other_is_online: boolean;
        };
        ClientFrame: {
            /** @constant */
            type: "send";
            acting_profile_id: components["schemas"]["Id"];
            conversation_id: components["schemas"]["Id"];
            client_message_id: components["schemas"]["Id"];
            body: components["schemas"]["Body"];
        } | {
            /** @constant */
            type: "read";
            acting_profile_id: components["schemas"]["Id"];
            conversation_id: components["schemas"]["Id"];
            seq: components["schemas"]["Seq"];
        };
        /** @description Clients must ignore types they do not know. */
        ServerFrame: {
            /** @constant */
            type: "ack";
            client_message_id: components["schemas"]["Id"];
            message: components["schemas"]["Message"];
        } | {
            /** @constant */
            type: "message";
            /** @description Which of the user's profiles it belongs to. */
            profile_id: components["schemas"]["Id"];
            message: components["schemas"]["Message"];
        } | {
            /** @constant */
            type: "deleted";
            conversation_id: components["schemas"]["Id"];
            seq: components["schemas"]["Seq"];
        } | {
            /** @constant */
            type: "error";
            client_message_id: string | null;
            /** @description The codes used by sendMessage, plus invalid, not_found, rate_limited and try_again. */
            code: string;
        };
        /** @description RFC 9457 problem details, plus a stable code. */
        Problem: {
            title: string;
            status: number;
            detail?: string;
            /** @description Stable and machine-readable. Clients branch on this, never on text. */
            code: string;
            /** @description One entry per invalid field. */
            errors?: {
                field: string;
                message: string;
            }[];
        };
        /** Format: uuid */
        Id: string;
        /** @enum {unknown} */
        ProfileType: "musician" | "band" | "jampad" | "venue";
        Handle: string;
        ProfileSummary: {
            id: components["schemas"]["Id"];
            type: components["schemas"]["ProfileType"];
            /** @enum {unknown} */
            status: "active" | "inactive";
            handle: components["schemas"]["Handle"];
            display_name: string;
            /** Format: uri */
            avatar_url: string | null;
            city: string;
            country: string;
        };
    };
    responses: {
        /** @description No valid access token. */
        Unauthorized: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description The item is public, but this user may not change it. */
        Forbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description Code: rate_limited. Wait for Retry-After seconds. */
        TooManyRequests: {
            headers: {
                "Retry-After"?: number;
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description Code: try_again. Another service did not answer in time. Nothing was changed, so retrying is safe. */
        Unavailable: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description The request is malformed or breaks a field rule. */
        BadRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description Does not exist, or is private and not visible to this user. */
        NotFound: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
    };
    parameters: {
        ConversationId: components["schemas"]["Id"];
        /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
        ActingProfile: components["schemas"]["Id"];
        /** @description The next_cursor from the previous page. */
        Cursor: string;
        Limit: number;
        /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
        CsrfToken: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    openChatSocket: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Switched to WebSocket */
            101: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            429: components["responses"]["TooManyRequests"];
            503: components["responses"]["Unavailable"];
        };
    };
    listConversations: {
        parameters: {
            query?: {
                /** @description requests holds first messages waiting for this profile's answer. */
                box?: "inbox" | "requests";
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
            };
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Most recently active first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Conversation"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            503: components["responses"]["Unavailable"];
        };
    };
    sendMessage: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    to_profile_id: components["schemas"]["Id"];
                    client_message_id: components["schemas"]["Id"];
                    body: components["schemas"]["Body"];
                };
            };
        };
        responses: {
            /** @description Saved. A retry returns the same message. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Message"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: awaiting_reply (one message only until they accept; also returned after a decline, which stays silent), not_allowed (includes blocks, and does not say so). */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            429: components["responses"]["TooManyRequests"];
            503: components["responses"]["Unavailable"];
        };
    };
    listMessages: {
        parameters: {
            query?: {
                before_seq?: number;
                after_seq?: number;
                limit?: components["parameters"]["Limit"];
            };
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                conversation_id: components["parameters"]["ConversationId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description In seq order, oldest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Message"][];
                        /** @description In the direction asked for. */
                        has_more: boolean;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    deleteMessage: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                conversation_id: components["parameters"]["ConversationId"];
                seq: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Deleted */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    markRead: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                conversation_id: components["parameters"]["ConversationId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: int64 */
                    seq: number;
                };
            };
        };
        responses: {
            /** @description Saved */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    answerConversation: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                conversation_id: components["parameters"]["ConversationId"];
                answer: "accept" | "decline";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The conversation in its new state */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Conversation"];
                };
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: not_requested. Already answered, or this side asked. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            503: components["responses"]["Unavailable"];
        };
    };
}
