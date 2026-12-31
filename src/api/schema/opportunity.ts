// Made by npm run contracts. Do not edit.

export interface paths {
    "/v1/opportunities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** What a band or musician has posted */
        get: operations["listOpportunities"];
        put?: never;
        /** Post an audition as a band, or a jam as a musician */
        post: operations["postOpportunity"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/opportunities/{opportunity_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        get: operations["getOpportunity"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Change some fields while it is open */
        patch: operations["updateOpportunity"];
        trace?: never;
    };
    "/v1/opportunities/{opportunity_id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Stop new applications for good
         * @description Applications already sent can still be decided. Repeating is harmless.
         */
        post: operations["closeOpportunity"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/opportunities/{opportunity_id}/applications": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        /** Applications received, for the author */
        get: operations["listReceivedApplications"];
        put?: never;
        /**
         * Apply as a musician
         * @description Applying is not agreeing to join. Being selected leads to an invite.
         */
        post: operations["apply"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/applications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Applications sent by the acting musician */
        get: operations["listMyApplications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/applications/{application_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                application_id: components["parameters"]["ApplicationId"];
            };
            cookie?: never;
        };
        get: operations["getApplication"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/applications/{application_id}/{decision}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                application_id: components["parameters"]["ApplicationId"];
                /** @description shortlist, select and reject are for the author. withdraw is for the applicant. Selecting for an audition sends a band invite soon after. */
                decision: "shortlist" | "select" | "reject" | "withdraw";
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["decideApplication"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/pdf-uploads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Get a short-lived URL to upload a PDF before applying
         * @description At most 20 a day. A PDF that no application uses within a day is deleted, and so is one whose only application was withdrawn or cancelled.
         */
        post: operations["startPdfUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/pdf-uploads/{upload_id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                upload_id: components["parameters"]["UploadId"];
            };
            cookie?: never;
        };
        /** See whether the file passed its checks */
        get: operations["getPdfUpload"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/pdf-uploads/{upload_id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                upload_id: components["parameters"]["UploadId"];
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Say the file is uploaded, so it can be checked. Repeating is harmless. */
        post: operations["completePdfUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/attachments/{attachment_id}/download": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                attachment_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        /**
         * Get a five-minute URL for a PDF
         * @description Only for the applicant and the author's side. The URL is never logged.
         */
        get: operations["downloadAttachment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/jam-invites": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listJamInvites"];
        put?: never;
        /** Ask another musician to jam */
        post: operations["sendJamInvite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/jam-invites/{invite_id}/{answer}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                invite_id: components["schemas"]["Id"];
                /** @description accept and reject are for the invitee. withdraw is for the inviter. */
                answer: "accept" | "reject" | "withdraw";
            };
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["answerJamInvite"];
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
        /**
         * Format: date-time
         * @description In the future, and at most 90 days after posting.
         */
        ClosesAt: string;
        /** @enum {unknown} */
        ApplicationStatus: "applied" | "shortlisted" | "selected" | "rejected" | "withdrawn" | "cancelled";
        CreateOpportunity: {
            /** @description New for each opportunity, the same for each retry. */
            client_request_id: components["schemas"]["Id"];
            /** @enum {unknown} */
            type: "audition" | "jam";
            title: components["schemas"]["Title"];
            description?: components["schemas"]["Description"];
            jampad_id?: components["schemas"]["Id"];
            closes_at: components["schemas"]["ClosesAt"];
            share_to_feed: boolean;
        };
        Opportunity: {
            id: components["schemas"]["Id"];
            /** @enum {unknown} */
            type: "audition" | "jam";
            author_profile_id: components["schemas"]["Id"];
            title: string;
            description: string;
            jampad_id: components["schemas"]["Id"] | null;
            /**
             * @description Closed once closes_at has passed.
             * @enum {unknown}
             */
            state: "open" | "closed";
            /** Format: date-time */
            closes_at: string;
            /** Format: int64 */
            version: number;
            /** Format: date-time */
            created_at: string;
        };
        AttachmentInput: {
            /** @constant */
            kind: "pdf";
            /** @description An approved upload by the same musician. */
            upload_id: components["schemas"]["Id"];
        } | {
            /** @constant */
            kind: "link";
            url: string;
        } | {
            /** @constant */
            kind: "youtube";
            /** @description Only the video ID is stored. */
            url: string;
        };
        /** @description One of file_name, url and youtube_video_id is set, to match kind. */
        Attachment: {
            id: components["schemas"]["Id"];
            /** @enum {unknown} */
            kind: "pdf" | "link" | "youtube";
            file_name?: string;
            url?: string;
            youtube_video_id?: string;
        };
        Application: {
            id: components["schemas"]["Id"];
            opportunity_id: components["schemas"]["Id"];
            applicant_profile_id: components["schemas"]["Id"];
            message: string;
            attachments: components["schemas"]["Attachment"][];
            /** @description The applicant sees applied while shortlisted, and also after a jam author declines. */
            status: components["schemas"]["ApplicationStatus"];
            /** Format: date-time */
            created_at: string;
        };
        JamInvite: {
            id: components["schemas"]["Id"];
            inviter_profile_id: components["schemas"]["Id"];
            invitee_profile_id: components["schemas"]["Id"];
            jampad_id: components["schemas"]["Id"] | null;
            message: string;
            /**
             * @description The inviter sees a declined invite as pending, then expired.
             * @enum {unknown}
             */
            status: "pending" | "accepted" | "rejected" | "withdrawn" | "expired" | "cancelled";
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            expires_at: string;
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
        /** @description The opportunity */
        Opportunity: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Opportunity"];
            };
        };
        /** @description The application */
        Application: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Application"];
            };
        };
        /** @description Newest first */
        Applications: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    items: components["schemas"]["Application"][];
                    next_cursor: string | null;
                };
            };
        };
        /** @description The upload */
        PdfUpload: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    id: components["schemas"]["Id"];
                    file_name: string;
                    /** @enum {unknown} */
                    status: "uploading" | "checking" | "approved" | "rejected";
                };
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
    };
    parameters: {
        OpportunityId: components["schemas"]["Id"];
        ApplicationId: components["schemas"]["Id"];
        UploadId: components["schemas"]["Id"];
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
    listOpportunities: {
        parameters: {
            query: {
                author_profile_id: components["schemas"]["Id"];
                state?: "open" | "closed";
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
                        items: components["schemas"]["Opportunity"][];
                        next_cursor: string | null;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
        };
    };
    postOpportunity: {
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
                "application/json": components["schemas"]["CreateOpportunity"];
            };
        };
        responses: {
            /** @description Posted. A retry returns the same one. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Opportunity"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            503: components["responses"]["Unavailable"];
        };
    };
    getOpportunity: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Opportunity"];
            404: components["responses"]["NotFound"];
        };
    };
    updateOpportunity: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: int64 */
                    version: number;
                    title?: components["schemas"]["Title"];
                    description?: components["schemas"]["Description"];
                    /** @description Jams only. */
                    jampad_id?: components["schemas"]["Id"] | null;
                    closes_at?: components["schemas"]["ClosesAt"];
                };
            };
        };
        responses: {
            200: components["responses"]["Opportunity"];
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: version_conflict (reload and retry), closed. */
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
    closeOpportunity: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Opportunity"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    listReceivedApplications: {
        parameters: {
            query?: {
                status?: components["schemas"]["ApplicationStatus"];
                /** @description The next_cursor from the previous page. */
                cursor?: components["parameters"]["Cursor"];
                limit?: components["parameters"]["Limit"];
            };
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Applications"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    apply: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                opportunity_id: components["parameters"]["OpportunityId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    message?: string;
                    attachments?: components["schemas"]["AttachmentInput"][];
                };
            };
        };
        responses: {
            /** @description Sent */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Application"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: already_applied, closed, own_opportunity, file_not_ready, not_allowed (includes blocks, and does not say so). */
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
    listMyApplications: {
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
            200: components["responses"]["Applications"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            503: components["responses"]["Unavailable"];
        };
    };
    getApplication: {
        parameters: {
            query?: never;
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                application_id: components["parameters"]["ApplicationId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Application"];
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    decideApplication: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                application_id: components["parameters"]["ApplicationId"];
                /** @description shortlist, select and reject are for the author. withdraw is for the applicant. Selecting for an audition sends a band invite soon after. */
                decision: "shortlist" | "select" | "reject" | "withdraw";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["Application"];
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            /** @description Code: already_decided. Withdrawing from a declined jam succeeds, so the decline stays silent. */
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
    startPdfUpload: {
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
                    file_name: string;
                    size_bytes: number;
                };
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
            429: components["responses"]["TooManyRequests"];
            503: components["responses"]["Unavailable"];
        };
    };
    getPdfUpload: {
        parameters: {
            query?: never;
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                upload_id: components["parameters"]["UploadId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: components["responses"]["PdfUpload"];
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    completePdfUpload: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                upload_id: components["parameters"]["UploadId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            202: components["responses"]["PdfUpload"];
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    downloadAttachment: {
        parameters: {
            query?: never;
            header: {
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                attachment_id: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Always downloads, never opens inside our site. */
            200: {
                headers: {
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uri */
                        url: string;
                        /** Format: date-time */
                        expires_at: string;
                    };
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            503: components["responses"]["Unavailable"];
        };
    };
    listJamInvites: {
        parameters: {
            query: {
                box: "incoming" | "outgoing";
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
                        items: components["schemas"]["JamInvite"][];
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
    sendJamInvite: {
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
                    invitee_profile_id: components["schemas"]["Id"];
                    jampad_id?: components["schemas"]["Id"];
                    message?: string;
                };
            };
        };
        responses: {
            /** @description Sent */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JamInvite"];
                };
            };
            400: components["responses"]["BadRequest"];
            401: components["responses"]["Unauthorized"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Codes: already_pending, not_allowed (includes blocks, and does not say so). already_pending is also returned after a decline, until the original invite would have expired, so the decline stays silent. */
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
    answerJamInvite: {
        parameters: {
            query?: never;
            header: {
                /** @description Required on every write. Copy the csrf_token cookie here. The service hashes it and compares it with the csrf claim in the access token. */
                "X-CSRF-Token": components["parameters"]["CsrfToken"];
                /** @description The profile the user is acting as. Used where the path does not already name it. The service checks ownership or band admin status every time. */
                "X-Acting-Profile-Id": components["parameters"]["ActingProfile"];
            };
            path: {
                invite_id: components["schemas"]["Id"];
                /** @description accept and reject are for the invitee. withdraw is for the inviter. */
                answer: "accept" | "reject" | "withdraw";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The invite in its new state */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JamInvite"];
                };
            };
            401: components["responses"]["Unauthorized"];
            404: components["responses"]["NotFound"];
            /** @description Code: not_pending. Withdrawing a declined invite succeeds, so the decline stays silent. */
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
