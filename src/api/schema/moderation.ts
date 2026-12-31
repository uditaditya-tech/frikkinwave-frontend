// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Report a post, comment or profile
         * @description Nobody is told who reported. Reporting the same thing again while it is waiting changes nothing. At most 20 a day for each person.
         */
        post: operations["report"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/moderation/cases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listCases"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/moderation/cases/{case_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                case_id: components["parameters"]["CaseId"];
            };
            cookie?: never;
        };
        get: operations["getCase"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/moderation/cases/{case_id}/decide": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                case_id: components["parameters"]["CaseId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["decideCase"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/moderation/actions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The record of every decision */
        get: operations["listActions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/moderation/actions/{action_id}/undo": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                action_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Lift a ban or show a hidden profile again
         * @description Band memberships, future concerts and open auditions that ended because of it do not come back. Removed posts and comments cannot be restored.
         */
        post: operations["undoAction"];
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
        /** @enum {unknown} */
        TargetType: "post" | "comment" | "profile";
        /** @enum {unknown} */
        Reason: "spam" | "harassment" | "hate" | "sexual" | "violence" | "impersonation" | "illegal" | "other";
        Case: {
            id: components["schemas"]["Id"];
            target_type: components["schemas"]["TargetType"];
            target_id: components["schemas"]["Id"];
            owner_profile_id: components["schemas"]["Id"];
            /** @description What it said when first reported. Null once cleared. */
            evidence: {
                text: string;
                image_urls: string[];
            } | null;
            /** @enum {unknown} */
            status: "open" | "closed";
            report_count: number;
            /** @description How many reports gave each reason. */
            reasons: {
                [key: string]: number;
            };
            /** Format: date-time */
            created_at: string;
        };
        Decision: {
            /** @enum {unknown} */
            action: "dismiss" | "remove_content" | "hide_profile" | "ban_user";
            /** @description Only for ban_user. */
            user_id?: components["schemas"]["Id"];
            /** @description Seen by moderators only. */
            note?: string;
        };
        Action: {
            id: components["schemas"]["Id"];
            case_id: components["schemas"]["Id"];
            moderator_user_id: components["schemas"]["Id"];
            /** @enum {unknown} */
            action: "dismiss" | "remove_content" | "hide_profile" | "ban_user" | "lift_hide" | "lift_ban";
            subject_id: components["schemas"]["Id"] | null;
            undoes_action_id: components["schemas"]["Id"] | null;
            note: string;
            /** Format: date-time */
            created_at: string;
        };
        /** Format: uuid */
        Id: string;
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
    };
    responses: {
        /** @description The request is malformed or breaks a field rule. */
        BadRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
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
        /** @description Does not exist, or is private and not visible to this user. */
        NotFound: {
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
    };
    parameters: {
        CaseId: components["schemas"]["Id"];
        /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
        CsrfToken: string;
        /** @description The next_cursor from the previous page. */
        Cursor: string;
        Limit: number;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    report: {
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
                    target_type: components["schemas"]["TargetType"];
                    target_id: components["schemas"]["Id"];
                    reason: components["schemas"]["Reason"];
                    note?: string;
                };
            };
        };
        responses: {
            /** @description Received */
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
            429: components["responses"]["TooManyRequests"];
            503: components["responses"]["Unavailable"];
        };
    };
    listCases: {
        parameters: {
            query?: {
                status?: "open" | "closed";
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Oldest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Case"][];
                        next_cursor: string | null;
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
        };
    };
    getCase: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                case_id: components["parameters"]["CaseId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The case, with what is needed to decide */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Case"] & {
                        /** @description What reporters wrote, newest first, without names. */
                        notes: string[];
                        /** @description Who runs the owner profile now, for choosing whom to ban. */
                        controllers: components["schemas"]["Id"][];
                        decision: components["schemas"]["Action"] | null;
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    decideCase: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                case_id: components["parameters"]["CaseId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Decision"];
            };
        };
        responses: {
            /** @description Decided. Hiding and bans take effect within seconds. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Action"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: already_decided, is_moderator (a moderator cannot be banned here), not_a_controller (user_id does not run this profile). */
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
    listActions: {
        parameters: {
            query?: {
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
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
                        items: components["schemas"]["Action"][];
                        next_cursor: string | null;
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
        };
    };
    undoAction: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                action_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    note: string;
                };
            };
        };
        responses: {
            /** @description The new action that undoes it */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Action"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: cannot_undo, already_undone. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
}
