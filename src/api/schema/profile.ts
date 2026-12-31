// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/me/profiles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Profiles the user owns or administers, for the profile switcher */
        get: operations["listMyProfiles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/instruments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The fixed list of instruments */
        get: operations["listInstruments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/genres": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The fixed list of genres */
        get: operations["listGenres"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/profiles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Names and pictures of up to 100 profiles
         * @description For lists that hold only IDs, such as comments. Answers come in the order that was asked. Hidden and deleted profiles are left out.
         */
        get: operations["listProfiles"];
        put?: never;
        /**
         * Create a musician, band, jam pad or venue
         * @description Creating a band makes the user's musician its first member and admin, so the user needs a musician profile first.
         */
        post: operations["createProfile"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/profiles/by-handle/{handle}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getProfileByHandle"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/profiles/{profile_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        get: operations["getProfile"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Change some fields
         * @description Fields left out are unchanged. Lists are replaced as a whole. A field that does not belong to the profile's type returns 400.
         */
        patch: operations["updateProfile"];
        trace?: never;
    };
    "/v1/profiles/{profile_id}/avatar-uploads": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Get a short-lived URL to upload an image straight to storage */
        post: operations["startAvatarUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/profiles/{profile_id}/avatar-uploads/{upload_id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
                upload_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Say the file is uploaded, so it can be checked
         * @description The old avatar stays until the new one passes its checks. Starting another upload replaces this one. Repeating the call is harmless.
         */
        post: operations["completeAvatarUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/musicians/{profile_id}/videos": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        get: operations["listVideos"];
        put?: never;
        post: operations["addVideo"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/musicians/{profile_id}/videos/{video_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
                video_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete: operations["removeVideo"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/bands/{band_id}/members": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                band_id: components["parameters"]["BandId"];
            };
            cookie?: never;
        };
        get: operations["listBandMembers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/bands/{band_id}/members/{musician_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                band_id: components["parameters"]["BandId"];
                musician_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Leave the band, or remove a member as an admin
         * @description If the last admin goes, the longest-serving member is promoted. If the last member goes, the band becomes inactive.
         */
        delete: operations["endBandMembership"];
        options?: never;
        head?: never;
        /**
         * Promote, demote, or set what an active member plays in this band
         * @description Only an admin may change is_admin. An admin or the member may change instrument_ids.
         */
        patch: operations["updateBandMember"];
        trace?: never;
    };
    "/v1/membership-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Requests to or from the acting musician or band */
        get: operations["listMembershipRequests"];
        put?: never;
        /**
         * Invite a musician, ask to join a band, or list a past member
         * @description The acting profile is the band for invite and past_member, and the musician for join_request; target_profile_id is the other side.
         */
        post: operations["createMembershipRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/membership-requests/{request_id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["acceptMembershipRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/membership-requests/{request_id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["rejectMembershipRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/membership-requests/{request_id}/withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Take back a request your side made */
        post: operations["withdrawMembershipRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/blocks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Profiles the acting profile has blocked */
        get: operations["listBlocks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/blocks/{profile_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        get?: never;
        /** Block a profile and cancel pending requests between the two */
        put: operations["blockProfile"];
        post?: never;
        delete: operations["unblockProfile"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Handle: string;
        /** @enum {unknown} */
        ProfileType: "musician" | "band" | "jampad" | "venue";
        /** @enum {unknown} */
        RequestKind: "invite" | "join_request" | "past_member";
        /** @enum {unknown} */
        RequestStatus: "pending" | "accepted" | "rejected" | "withdrawn" | "expired" | "cancelled";
        /** @enum {unknown} */
        SkillLevel: "beginner" | "intermediate" | "advanced" | "professional";
        IdList: components["schemas"]["Id"][];
        CatalogItem: {
            id: components["schemas"]["Id"];
            name: string;
        };
        MusicianInstrumentInput: {
            instrument_id: components["schemas"]["Id"];
            skill_level: components["schemas"]["SkillLevel"];
        };
        HourlyRate: {
            /** @description A decimal as text, so no precision is lost. */
            amount: string;
            currency: string;
        };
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
        /** @description The details object matches the type; the other three are absent. */
        Profile: components["schemas"]["ProfileSummary"] & {
            bio: string;
            genres: components["schemas"]["CatalogItem"][];
            /**
             * Format: int64
             * @description Send this back when updating.
             */
            version: number;
            /** @description Whether this user owns or administers the profile. */
            can_edit: boolean;
            /** Format: date-time */
            created_at: string;
            /** @description The newest avatar upload, until it is approved. Only for those who can edit the profile. */
            avatar_upload?: null | {
                upload_id: components["schemas"]["Id"];
                /** @enum {unknown} */
                status: "uploading" | "processing" | "rejected";
                /** @enum {unknown} */
                reject_reason: "invalid_file" | "moderation" | null;
            };
            musician?: {
                experience_years: number | null;
                instruments: {
                    instrument: components["schemas"]["CatalogItem"];
                    skill_level: components["schemas"]["SkillLevel"];
                }[];
            };
            band?: {
                /** Format: date */
                formed_on: string | null;
                show_past_members: boolean;
                accepts_join_requests: boolean;
            };
            jampad?: {
                area: string;
                /** @description Null unless public or the owner is asking. */
                address: string | null;
                /** @description Rounded to two decimals whenever address is null. */
                lat: number;
                /** @description Rounded to two decimals whenever address is null. */
                lng: number;
                is_address_public: boolean;
                hourly_rate: components["schemas"]["HourlyRate"] | null;
                capacity: number | null;
            };
            venue?: {
                address: string;
                lat: number;
                lng: number;
                capacity: number | null;
            };
        };
        /** @description Send the details object that matches the type, and no other. */
        CreateProfile: {
            type: components["schemas"]["ProfileType"];
            handle: components["schemas"]["Handle"];
            display_name: string;
            bio?: string;
            city: string;
            country: string;
            genre_ids?: components["schemas"]["IdList"];
            share_to_feed: boolean;
            musician?: components["schemas"]["MusicianInput"];
            band?: components["schemas"]["BandInput"];
            jampad?: components["schemas"]["JampadInput"] & unknown;
            venue?: components["schemas"]["VenueInput"] & unknown;
        } & ({
            /** @constant */
            type?: "musician";
            band?: never;
            jampad?: never;
            venue?: never;
        } | {
            /** @constant */
            type?: "band";
            musician?: never;
            jampad?: never;
            venue?: never;
        } | {
            /** @constant */
            type?: "jampad";
            musician?: never;
            band?: never;
            venue?: never;
        } | {
            /** @constant */
            type?: "venue";
            musician?: never;
            band?: never;
            jampad?: never;
        });
        UpdateProfile: {
            /**
             * Format: int64
             * @description The version being edited. A newer one on the server returns 409.
             */
            version: number;
            handle?: components["schemas"]["Handle"];
            display_name?: string;
            bio?: string;
            city?: string;
            country?: string;
            genre_ids?: components["schemas"]["IdList"];
            musician?: components["schemas"]["MusicianInput"];
            band?: components["schemas"]["BandInput"];
            jampad?: components["schemas"]["JampadInput"];
            venue?: components["schemas"]["VenueInput"];
        };
        MusicianInput: {
            experience_years?: number | null;
            instruments?: components["schemas"]["MusicianInstrumentInput"][];
        };
        BandInput: {
            /** Format: date */
            formed_on?: string | null;
            show_past_members?: boolean;
            accepts_join_requests?: boolean;
        };
        JampadInput: {
            area?: string;
            address?: string;
            lat?: number;
            lng?: number;
            /** @default false */
            is_address_public: boolean;
            hourly_rate?: components["schemas"]["HourlyRate"] | null;
            capacity?: number | null;
        };
        VenueInput: {
            address?: string;
            lat?: number;
            lng?: number;
            capacity?: number | null;
        };
        Video: {
            id: components["schemas"]["Id"];
            youtube_video_id: string;
            title: string;
            share_to_feed: boolean;
            /** Format: date-time */
            created_at: string;
        };
        BandMember: {
            musician: components["schemas"]["ProfileSummary"];
            is_admin: boolean;
            instruments: components["schemas"]["CatalogItem"][];
            /** Format: date-time */
            joined_at: string;
            /** Format: date-time */
            left_at: string | null;
        };
        CreateMembershipRequest: {
            kind: components["schemas"]["RequestKind"];
            target_profile_id: components["schemas"]["Id"];
            /**
             * @description Used only if this immediately accepts the other side's request.
             * @default false
             */
            share_to_feed: boolean;
            /** Format: date */
            past_joined_on?: string;
            /** Format: date */
            past_left_on?: string;
        } & ({
            /** @constant */
            kind?: "past_member";
        } | {
            /** @enum {unknown} */
            kind?: "invite" | "join_request";
            past_joined_on?: never;
            past_left_on?: never;
        });
        MembershipRequest: {
            id: components["schemas"]["Id"];
            kind: components["schemas"]["RequestKind"];
            status: components["schemas"]["RequestStatus"];
            band: components["schemas"]["ProfileSummary"];
            musician: components["schemas"]["ProfileSummary"];
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            expires_at: string;
            /** Format: date-time */
            responded_at: string | null;
            /** Format: date */
            past_joined_on: string | null;
            /** Format: date */
            past_left_on: string | null;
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
        ImageUploadRequest: {
            /** @enum {unknown} */
            content_type: "image/jpeg" | "image/png" | "image/webp";
            size_bytes: number;
        };
        Upload: {
            upload_id: components["schemas"]["Id"];
            /** Format: uri */
            upload_url: string;
            headers: {
                [key: string]: string;
            };
            /** Format: date-time */
            expires_at: string;
        };
    };
    responses: {
        /** @description The whole list, sorted by name */
        Catalog: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    items: components["schemas"]["CatalogItem"][];
                };
            };
        };
        /** @description The profile */
        Profile: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Profile"];
            };
        };
        /** @description The request in its new state */
        MembershipRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["MembershipRequest"];
            };
        };
        /** @description Code: not_pending. Already answered, or expired. */
        NotPending: {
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
        ProfileId: components["schemas"]["Id"];
        BandId: components["schemas"]["Id"];
        RequestId: components["schemas"]["Id"];
        /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
        CsrfToken: string;
        /** @description The next_cursor from the previous page. */
        Cursor: string;
        Limit: number;
        /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
        ActingProfile: components["schemas"]["Id"];
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    listMyProfiles: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description All of them; not paginated. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["ProfileSummary"][];
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
        };
    };
    listInstruments: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Catalog"];
        };
    };
    listGenres: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Catalog"];
        };
    };
    listProfiles: {
        parameters: {
            query: {
                /** @description Repeated: id=<uuid>&id=<uuid>. */
                id: components["schemas"]["Id"][];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The profiles that exist */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["ProfileSummary"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
        };
    };
    createProfile: {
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
                "application/json": components["schemas"]["CreateProfile"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Profile"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            /** @description Codes: handle_taken, musician_exists, musician_required. */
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
    getProfileByHandle: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                handle: components["schemas"]["Handle"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Profile"];
            404: components["responses"]["NotFound"];
        };
    };
    getProfile: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Profile"];
            404: components["responses"]["NotFound"];
        };
    };
    updateProfile: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateProfile"];
            };
        };
        responses: {
            200: components["responses"]["Profile"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: version_conflict (reload and retry), handle_taken. */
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
    startAvatarUpload: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ImageUploadRequest"];
            };
        };
        responses: {
            /** @description PUT the file to upload_url with exactly these headers. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Upload"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    completeAvatarUpload: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
                upload_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Queued for checking */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: upload_replaced. */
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
    listVideos: {
        parameters: {
            query?: {
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
            };
            header?: never;
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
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
                        items: components["schemas"]["Video"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            404: components["responses"]["NotFound"];
        };
    };
    addVideo: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description A YouTube link. Only the video ID is stored. */
                    url: string;
                    title: string;
                    share_to_feed: boolean;
                };
            };
        };
        responses: {
            /** @description Added */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Video"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: video_exists. */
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
    removeVideo: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
                video_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Removed */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listBandMembers: {
        parameters: {
            query?: {
                /** @description Past members are listed only if the band shows them. Otherwise the list is empty, except for the band's admins. */
                state?: "active" | "past";
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
            };
            header?: never;
            path: {
                band_id: components["parameters"]["BandId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Longest-serving first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["BandMember"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            404: components["responses"]["NotFound"];
        };
    };
    endBandMembership: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                band_id: components["parameters"]["BandId"];
                musician_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No longer a member */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    updateBandMember: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
            };
            path: {
                band_id: components["parameters"]["BandId"];
                musician_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    is_admin?: boolean;
                    instrument_ids?: components["schemas"]["IdList"];
                };
            };
        };
        responses: {
            /** @description Updated */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BandMember"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Code: last_admin. Promote someone else first. */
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
    listMembershipRequests: {
        parameters: {
            query: {
                box: "incoming" | "outgoing";
                status?: components["schemas"]["RequestStatus"];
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
            /** @description Newest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["MembershipRequest"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
        };
    };
    createMembershipRequest: {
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
                "application/json": components["schemas"]["CreateMembershipRequest"];
            };
        };
        responses: {
            /** @description The other side had already asked, so that request is now accepted and is returned here. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MembershipRequest"];
                };
            };
            /** @description Pending */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MembershipRequest"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: already_member, already_pending, join_requests_closed, rejected_recently (wait 30 days), not_allowed (includes blocks, and does not say so). */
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
    acceptMembershipRequest: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @description Ignored for past_member, which is never posted. */
                    share_to_feed: boolean;
                };
            };
        };
        responses: {
            200: components["responses"]["MembershipRequest"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["NotPending"];
        };
    };
    rejectMembershipRequest: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["MembershipRequest"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["NotPending"];
        };
    };
    withdrawMembershipRequest: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                request_id: components["parameters"]["RequestId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["MembershipRequest"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["NotPending"];
        };
    };
    listBlocks: {
        parameters: {
            query?: {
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
            /** @description Newest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["ProfileSummary"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
        };
    };
    blockProfile: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Blocked. Repeating is harmless. */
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
        };
    };
    unblockProfile: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                profile_id: components["parameters"]["ProfileId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Not blocked. Repeating is harmless. */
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
