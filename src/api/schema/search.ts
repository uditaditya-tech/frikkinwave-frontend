// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search everything
         * @description Words such as an instrument, a genre or a city become filters. Filters sent by the browser win over those found in the text, and every result fits them. Of those found in the text, only the place must fit. A kind, an instrument or a genre only moves what fits up. Results come from the best 100 matches, so paging ends there.
         */
        get: operations["search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/search/similar-posts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Posts like this one
         * @description Uses stored embeddings, so it makes no model call. Empty for a post without text, and for a second or so after it was published.
         */
        get: operations["findSimilarPosts"];
        put?: never;
        post?: never;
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
        Kind: "musician" | "band" | "jampad" | "venue" | "post" | "concert" | "audition" | "jam" | "news";
        /** @description A card. The full page comes from the owning service. */
        Result: {
            kind: components["schemas"]["Kind"];
            id: components["schemas"]["Id"];
            /** @description Empty for posts. */
            title: string;
            snippet: string;
            /** Format: uri */
            image_url: string | null;
            /** @description For posts, concerts, auditions and jams. */
            author: {
                profile_id: components["schemas"]["Id"];
                display_name: string;
            } | null;
            city: string | null;
            country: string | null;
            /**
             * Format: date-time
             * @description Concerts only.
             */
            starts_at: string | null;
            /**
             * Format: date-time
             * @description Auditions and jams only.
             */
            closes_at: string | null;
            /**
             * Format: uri
             * @description News only. Links to the first source.
             */
            news_url: string | null;
        };
        /** Format: uuid */
        Id: string;
        CatalogItem: {
            id: components["schemas"]["Id"];
            name: string;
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
        /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
        ActingProfile: components["schemas"]["Id"];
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
    search: {
        parameters: {
            query: {
                q: string;
                /** @description Repeat to allow several. Leave out for a mix. */
                kind?: components["schemas"]["Kind"][];
                /** @description Any of these. */
                instrument_id?: components["schemas"]["Id"][];
                /** @description Any of these. */
                genre_id?: components["schemas"]["Id"][];
                city?: string;
                country?: string;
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
            /** @description Best first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Result"][];
                        next_cursor: string | null;
                        /** @description Filters found in the text, so the browser can show and remove them. */
                        understood: {
                            kinds: components["schemas"]["Kind"][];
                            instruments: components["schemas"]["CatalogItem"][];
                            genres: components["schemas"]["CatalogItem"][];
                            city: string | null;
                            country: string | null;
                        };
                        /**
                         * @description keyword when a model was slow, failed, or reached the daily limit.
                         * @enum {unknown}
                         */
                        mode: "hybrid" | "keyword";
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            429: components["responses"]["TooManyRequests"];
            503: components["responses"]["Unavailable"];
        };
    };
    findSimilarPosts: {
        parameters: {
            query: {
                post_id: components["schemas"]["Id"];
                limit?: number;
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
            /** @description Closest first, without the post itself */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Result"][];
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
}
