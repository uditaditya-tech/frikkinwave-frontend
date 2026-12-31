import { deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";

/** A plain red PNG, made here so that no picture has to be kept. */
function png(size: number): Buffer {
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    let crc = 0xffffffff;
    for (const byte of body)
      crc = (table[(crc ^ byte) & 255] ^ (crc >>> 8)) >>> 0;
    const [length, end] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, body, end]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([
    Buffer.from([0]),
    Buffer.alloc(size * 3, Buffer.from([199, 50, 27])),
  ]);
  const rows = Buffer.concat(Array.from({ length: size }, () => row));
  const start = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    start,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export const RED = { name: "me.png", mimeType: "image/png", buffer: png(400) };

/** What a server on another address must say before the browser accepts its answer. */
export const CORS = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Headers":
    "Content-Type, X-CSRF-Token, X-Acting-Profile-Id",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
};

/** Answers in place of storage, one status after the other. The last one stays. */
export async function pretendStorage(page: Page, answers: number[]) {
  const sent: { name: string; bytes: number }[] = [];
  await page.route(/r2\.cloudflarestorage\.com/, (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    sent.push({
      name: route.request().url().split("/").pop() ?? "",
      bytes: route.request().postDataBuffer()?.length ?? 0,
    });
    const status = answers[Math.min(sent.length, answers.length) - 1];
    return route.fulfill({ status, headers: CORS });
  });
  return sent;
}
