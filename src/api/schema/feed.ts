// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/feed": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The acting profile's feed
         * @description Ranked by age, with a boost for items from the profile's country. At most about one item in eight is news. The order is fixed when the first page is opened and kept for 10 minutes, so scrolling neither repeats nor skips items. A later cursor still works, but may repeat a few.
         */
        get: operations["getFeed"];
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
        /** @description The object named after the type is present; the others are absent. */
        FeedItem: {
            id: components["schemas"]["Id"];
            /**
             * @description Clients must ignore types they do not know.
             * @enum {unknown}
             */
            type: "profile_created" | "member_joined" | "video" | "post" | "concert" | "concert_reminder" | "audition" | "jam" | "news";
            /** @enum {unknown} */
            reason: "following" | "nearby" | "news";
            /** Format: date-time */
            occurred_at: string;
            /** @description Null for news. */
            actor: components["schemas"]["ProfileSummary"] | null;
            /** @description For posts, concerts, concert reminders and news. Null for other types, and when counts could not be loaded. */
            engagement: components["schemas"]["Engagement"] | null;
            /** @description The new profile is the actor. */
            profile_created?: Record<string, never>;
            /** @description The band is the actor. */
            member_joined?: {
                musician: components["schemas"]["ProfileSummary"];
            };
            video?: {
                youtube_video_id: string;
                title: string;
            };
            post?: components["schemas"]["Post"];
            concert?: components["schemas"]["FeedConcert"];
            concert_reminder?: components["schemas"]["FeedConcert"];
            audition?: components["schemas"]["FeedOpportunity"];
            jam?: components["schemas"]["FeedOpportunity"];
            news?: {
                story_id: components["schemas"]["Id"];
                headline: string;
                sources: {
                    name: string;
                    /** Format: uri */
                    url: string;
                }[];
            };
        };
        /** @description The venue is the actor. */
        FeedConcert: {
            concert_id: components["schemas"]["Id"];
            title: string;
            /** Format: date-time */
            starts_at: string;
            time_zone: string;
            /** @enum {unknown} */
            status: "scheduled" | "cancelled";
            performers: components["schemas"]["ProfileSummary"][];
        };
        FeedOpportunity: {
            opportunity_id: components["schemas"]["Id"];
            title: string;
            /** Format: date-time */
            closes_at: string;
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
        Engagement: {
            /** @description As sent in the request. */
            target: string;
            like_count: number;
            /** @description 1000 means 1000 or more. */
            comment_count: number;
            follower_count: number;
            liked: boolean;
            followed: boolean;
        };
        PostImage: {
            id: components["schemas"]["Id"];
            /** @enum {unknown} */
            status: "pending" | "approved" | "rejected";
            /** @enum {unknown} */
            reject_reason: "invalid_file" | "moderation" | null;
            /** @description Smallest first. Empty until approved. */
            sizes: {
                width: number;
                /** Format: uri */
                url: string;
            }[];
            width: number | null;
            height: number | null;
        };
        Post: {
            id: components["schemas"]["Id"];
            author_profile_id: components["schemas"]["Id"];
            caption: string;
            /**
             * @description Everyone but the author sees only published posts.
             * @enum {unknown}
             */
            status: "uploading" | "processing" | "published" | "rejected";
            images: components["schemas"]["PostImage"][];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            published_at: string | null;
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
        /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
        ActingProfile: components["schemas"]["Id"];
        /** @description The next_cursor from the previous page. */
        Cursor: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getFeed: {
        parameters: {
            query?: {
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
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
            /** @description A page of the feed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["FeedItem"][];
                        next_cursor: string | null;
                        /** @description Another service was slow, so some items or counts are missing. The page is still worth showing. */
                        partial: boolean;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            503: components["responses"]["Unavailable"];
        };
    };
}
