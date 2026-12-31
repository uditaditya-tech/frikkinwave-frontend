import { api } from "@/api/client";
import { putFile, Unusable } from "@/api/upload";

const MOST = 20 * 1024 * 1024;
const PATIENCE = 60_000;

/** Sends a PDF straight to storage and waits until it has been checked. */
export async function sendPdf(file: File, acting: string): Promise<string> {
  // Some systems do not know the type of a file, but they all know its name.
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name))
    throw new Unusable("Only PDF files.");
  if (file.size > MOST) throw new Unusable("It is larger than 20 MB.");
  if (file.size === 0) throw new Unusable("The file is empty.");

  const link = await api("post", "/v1/pdf-uploads", {
    body: { file_name: file.name.slice(-200), size_bytes: file.size },
    acting,
  });
  await putFile(link, file);
  const as = { path: { upload_id: link.upload_id }, acting };
  let { status } = await api(
    "post",
    "/v1/pdf-uploads/{upload_id}/complete",
    as,
  );
  const until = Date.now() + PATIENCE;
  while (status === "checking" || status === "uploading") {
    if (Date.now() > until) throw new Error("the check takes too long");
    await new Promise((done) => setTimeout(done, 1000));
    ({ status } = await api("get", "/v1/pdf-uploads/{upload_id}", as));
  }
  if (status === "rejected") throw new Unusable("It can’t be read as a PDF.");
  return link.upload_id;
}
