import { API } from "../src/config";
import { expect, makeProfile, test } from "./people";
import { CORS, pretendStorage, RED } from "./red";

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
  await page.route(`${API}/v1/profiles/*/avatar-uploads`, (route) =>
    route.fulfill({
      status: 201,
      headers: CORS,
      json: {
        upload_id: "0198a0a0-0000-7000-8000-000000000001",
        upload_url: "https://test.r2.cloudflarestorage.com/file",
        headers: { "Content-Type": "image/png" },
        expires_at: "2099-01-01T00:00:00Z",
      },
    }),
  );
  await page.route(`${API}/v1/profiles/*/avatar-uploads/*/complete`, (route) =>
    route.fulfill({ status: 202, headers: CORS }),
  );
  const sent = await pretendStorage(page, [503, 200]);
  await page.goto(`/you/${made.id}`);
  await page.getByLabel("Add a picture").setInputFiles(RED);
  await expect(page.getByText("Your new picture is there.")).toBeVisible();
  expect(sent).toHaveLength(2);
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
