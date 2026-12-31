export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];
const MOST = 10 * 1024 * 1024;

/** The file itself is the problem, so the words can be shown as they are. */
export class Unusable extends Error {}

export function imageRequest(file: File): {
  content_type: ImageType;
  size_bytes: number;
} {
  if (!IMAGE_TYPES.includes(file.type as ImageType)) {
    throw new Unusable("Choose a JPEG, PNG or WebP picture.");
  }
  if (file.size > MOST)
    throw new Unusable("That picture is larger than 10 MB.");
  return { content_type: file.type as ImageType, size_bytes: file.size };
}

/** Storage is sometimes busy for a moment. Sending the same file again is harmless. */
export async function putFile(
  link: { upload_url: string; headers: Record<string, string> },
  file: File,
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(link.upload_url, {
        method: "PUT",
        headers: link.headers,
        body: file,
        signal: AbortSignal.timeout(60_000),
      });
      if (response.ok) return;
      if (response.status < 500)
        throw new Unusable("The picture was not accepted.");
    } catch (error) {
      if (error instanceof Unusable) throw error;
    }
    if (attempt === 3) throw new Error("storage");
    await new Promise((done) => setTimeout(done, attempt * 1000));
  }
}
