/** Where the API is. The site and the API must share a parent domain, or nobody can sign in. */
export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:18000";
