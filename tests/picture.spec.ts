import { deflateSync } from "node:zlib";
import { API } from "../src/config";
import { expect, makeProfile, test } from "./people";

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
const RED = { name: "me.png", mimeType: "image/png", buffer: png(400) };

test("a picture that is not one is refused before anything is sent", async ({
  signedIn: page,
  account,
}) => {
  const made = await makeProfile(account, "musician", "Asha Test");
  await page.goto(`/you/${made.id}`);
  await page.getByLabel("Add a picture").setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF"),
  });
  await expect(
    page.getByText("Choose a JPEG, PNG or WebP picture."),
  ).toBeVisible();
});

test("storage that is busy for a moment is asked again", async ({
  signedIn: page,
  account,
}) => {
  const made = await makeProfile(account, "musician", "Asha Test");
  const cors = {
    "Access-Control-Allow-Origin": "http://localhost:3000",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "*, Content-Type, X-CSRF-Token",
  };
  await page.route(`${API}/v1/profiles/*/avatar-uploads`, (route) =>
    route.fulfill({
      status: 201,
      headers: cors,
      json: {
        upload_id: "0198a0a0-0000-7000-8000-000000000001",
        upload_url: "https://test.r2.cloudflarestorage.com/file",
        headers: { "Content-Type": "image/png" },
        expires_at: "2099-01-01T00:00:00Z",
      },
    }),
  );
  await page.route(`${API}/v1/profiles/*/avatar-uploads/*/complete`, (route) =>
    route.fulfill({ status: 202, headers: cors }),
  );
  const answers = [503, 200];
  let sent = 0;
  await page.route("https://test.r2.cloudflarestorage.com/file", (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: { ...cors, "Access-Control-Allow-Methods": "PUT" },
      });
    }
    return route.fulfill({ status: answers[sent++], headers: cors });
  });
  await page.goto(`/you/${made.id}`);
  await page.getByLabel("Add a picture").setInputFiles(RED);
  await expect(page.getByText("Your new picture is there.")).toBeVisible();
  expect(sent).toBe(2);
});

test("a new picture is checked, then shown everywhere", async ({
  signedIn: page,
  account,
}, info) => {
  // Real storage. The checks on GitHub have no key for it, and one pass is enough.
  test.skip(
    Boolean(process.env.CI) || info.project.name === "phone",
    "needs a storage key",
  );
  const made = await makeProfile(account, "musician", "Asha Test");
  await page.goto(`/you/${made.id}`);
  await page.getByLabel("Your name").fill("Typed meanwhile");
  await page.getByLabel("Add a picture").setInputFiles(RED);
  await expect(page.getByText("Checking your picture …")).toBeVisible();
  await expect(page.getByLabel("Change picture")).toBeAttached({
    timeout: 30_000,
  });
  await expect(page.getByText("Your new picture is there.")).toBeVisible();
  await expect(page.getByRole("banner").locator("img").first()).toBeVisible();
  // What was being typed is still there, and the picture does not count as an edit.
  await expect(page.getByLabel("Your name")).toHaveValue("Typed meanwhile");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Saved." }),
  ).toBeVisible();
});
