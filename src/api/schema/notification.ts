// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Server-sent events
         * @description A small hint each time something new is ready; the browser then fetches
         *     it. Each hint's id is the notification's seq:
         *
         *         id: 42
         *         event: notification
         *         data: {"seq": 42}
         *
         *     The browser reconnects by itself and sends Last-Event-ID. If anything is
         *     newer, one hint with the newest seq is sent at once. A comment line every
         *     20 seconds keeps the connection open.
         *
         *     The stream ends when the access token expires. Before a restart, the
         *     server sends a random retry time of up to 30 seconds, so everyone does
         *     not come back together.
         */
        get: operations["openLiveStream"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listNotifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/notifications/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark some as read, or everything up to one */
        post: operations["markNotificationsRead"];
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
        /**
         * @description Clients must ignore types they do not know.
         * @enum {unknown}
         */
        NotificationType: "band_invite" | "join_request" | "past_member_request" | "request_accepted" | "removed_from_band" | "admin_changed" | "concert_added" | "concert_removed" | "band_withdrew" | "concert_changed" | "concert_cancelled" | "concert_reminder" | "application_received" | "application_rejected" | "jam_invite" | "jam_accepted" | "comment" | "message" | "message_request" | "message_request_accepted";
        Notification: {
            /** Format: int64 */
            seq: number;
            type: components["schemas"]["NotificationType"];
            /** @description Which of the user's profiles it is about. */
            profile_id: components["schemas"]["Id"];
            /** @description Null when the system did it, or that profile is gone. */
            actor: {
                profile_id: components["schemas"]["Id"];
                display_name: string;
            } | null;
            /** @enum {unknown} */
            subject_type: "band" | "membership_request" | "concert" | "opportunity" | "application" | "jam_invite" | "post" | "conversation";
            subject_id: components["schemas"]["Id"];
            /** @description Small details for display, such as a concert's title and start. Never message text. */
            payload: Record<string, never>;
            read: boolean;
            /** Format: date-time */
            created_at: string;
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
        /** @description The request is malformed or breaks a field rule. */
        BadRequest: {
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
    };
    parameters: {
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
    openLiveStream: {
        parameters: {
            query?: never;
            header?: {
                "Last-Event-ID"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The stream */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "text/event-stream": string;
                };
            };
            401: components["responses"]["Unauthorized"];
            429: components["responses"]["TooManyRequests"];
        };
    };
    listNotifications: {
        parameters: {
            query?: {
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
                /** @description The seq from a live hint. If the nearest database copy has not received it yet, the answer comes from the primary instead. */
                min_seq?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Newest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Notification"][];
                        next_cursor: string | null;
                        /** @description 100 means 100 or more. */
                        unread_count: number;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
        };
    };
    markNotificationsRead: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    seqs: number[];
                } | {
                    /** Format: int64 */
                    up_to_seq: number;
                };
            };
        };
        responses: {
            /** @description Marked. Repeating is harmless. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
        };
    };
}
