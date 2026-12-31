// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/concerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Concerts at a venue, or that a band plays
         * @description Send exactly one of venue_id and band_id.
         */
        get: operations["listConcerts"];
        put?: never;
        /**
         * Create and announce a concert
         * @description The acting profile must be a venue the user created. Bands do not have to accept, but each is told and can withdraw.
         */
        post: operations["createConcert"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/concerts/{concert_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        get: operations["getConcert"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Change details, the time or the line-up
         * @description Only a scheduled concert that has not started. Fields left out are unchanged. The line-up is replaced as a whole, except that a band hidden at the moment keeps its place, because the venue was not shown it.
         */
        patch: operations["updateConcert"];
        trace?: never;
    };
    "/v1/concerts/{concert_id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancel for good. Repeating is harmless. */
        post: operations["cancelConcert"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/concerts/{concert_id}/withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Take the acting band off the line-up
         * @description The venue is told, and cannot add the band back to this concert. Repeating is harmless.
         */
        post: operations["withdrawFromConcert"];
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
        Title: string;
        Description: string;
        /** @description An IANA name, such as Asia/Kolkata. Unknown names return 400. */
        TimeZone: string;
        /**
         * Format: date-time
         * @description With its offset from UTC. In the future, and within five years.
         */
        StartsAt: string;
        /** @description Band IDs in playing order. May be empty. */
        LineUp: components["schemas"]["Id"][];
        Concert: {
            id: components["schemas"]["Id"];
            venue_id: components["schemas"]["Id"];
            title: string;
            description: string;
            /** Format: date-time */
            starts_at: string;
            time_zone: string;
            /** @enum {unknown} */
            status: "scheduled" | "cancelled";
            performer_band_ids: components["schemas"]["Id"][];
            /** Format: int64 */
            version: number;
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
        /** @description The concert */
        Concert: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Concert"];
            };
        };
        /** @description Code: band_not_allowed. Includes blocks, and does not say so. */
        BandNotAllowed: {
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
        /** @description Code: try_again. Another service did not answer in time. Nothing was changed, so retrying is safe. */
        Unavailable: {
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
        ConcertId: components["schemas"]["Id"];
        /** @description The next_cursor from the previous page. */
        Cursor: string;
        Limit: number;
        /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
        CsrfToken: string;
        /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
        ActingProfile: components["schemas"]["Id"];
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    listConcerts: {
        parameters: {
            query?: {
                venue_id?: components["schemas"]["Id"];
                band_id?: components["schemas"]["Id"];
                /** @description Upcoming is soonest first and leaves out cancelled concerts. Past is newest first. */
                when?: "upcoming" | "past";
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
            /** @description A page of concerts */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Concert"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
        };
    };
    createConcert: {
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
                    /** @description New for each concert, the same for each retry. */
                    client_request_id: components["schemas"]["Id"];
                    title: components["schemas"]["Title"];
                    description?: components["schemas"]["Description"];
                    starts_at: components["schemas"]["StartsAt"];
                    time_zone: components["schemas"]["TimeZone"];
                    performer_band_ids: components["schemas"]["LineUp"];
                    share_to_feed: boolean;
                };
            };
        };
        responses: {
            /** @description Created. A retry returns the same concert. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Concert"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            409: components["responses"]["BandNotAllowed"];
            503: components["responses"]["Unavailable"];
        };
    };
    getConcert: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Concert"];
            404: components["responses"]["NotFound"];
        };
    };
    updateConcert: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /**
                     * Format: int64
                     * @description The version being edited. A newer one on the server returns 409.
                     */
                    version: number;
                    title?: components["schemas"]["Title"];
                    description?: components["schemas"]["Description"];
                    starts_at?: components["schemas"]["StartsAt"];
                    time_zone?: components["schemas"]["TimeZone"];
                    performer_band_ids?: components["schemas"]["LineUp"];
                };
            };
        };
        responses: {
            200: components["responses"]["Concert"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: version_conflict (reload and retry), not_editable (started or cancelled), band_withdrew, band_not_allowed. */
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
    cancelConcert: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Concert"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: not_editable. Already started. */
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
    withdrawFromConcert: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                concert_id: components["parameters"]["ConcertId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No longer on the line-up */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: not_editable. Already started. */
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
