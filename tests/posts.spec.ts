import { API } from "../src/config";
import { another, ask, expect, makeProfile, test, visible } from "./people";
import { CORS, pretendStorage, RED } from "./red";

const ID = "0198a0a0-0000-7000-8000-000000000001";

test("when a picture cannot be sent, no half post is left behind", async ({
  signedIn: page,
  account,
}) => {
  await makeProfile(account, "musician", "Asha Test");
  const asked: string[] = [];
  const bodies: unknown[] = [];
  await page.route(`${API}/v1/posts**`, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    asked.push(request.method());
    if (request.method() === "DELETE")
      return route.fulfill({ status: 204, headers: CORS });
    bodies.push(request.postDataJSON());
    return route.fulfill({
      status: 201,
      headers: CORS,
      json: {
        post: { id: ID, status: "uploading", images: [] },
        uploads: ["a", "b"].map((name) => ({
          upload_url: `https://test.r2.cloudflarestorage.com/${name}`,
          headers: { "Content-Type": "image/png" },
        })),
      },
    });
  });
  await page.route(`${API}/v1/posts/**`, (route) => {
    asked.push(
      `${route.request().method()} ${route.request().url().split("/v1/")[1]}`,
    );
    return route.fulfill({ status: 204, headers: CORS });
  });
  const sent = await pretendStorage(page, [200, 403]);

  await page.goto("/create");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(visible(page, "Choose at least one picture.")).toBeVisible();
  const choose = page.getByLabel("Choose pictures");
  await choose.setInputFiles([
    RED,
    {
      ...RED,
      name: "big.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.alloc(100),
    },
    { ...RED, name: "cv.pdf", mimeType: "application/pdf" },
  ]);
  await expect(visible(page, /cv.pdf: Choose a JPEG/)).toBeVisible();
  await expect(page.getByRole("img", { name: /^Your choice/ })).toHaveCount(2);
  await page.getByRole("button", { name: "Move picture 2 forward" }).click();
  await page.getByLabel("Words").fill("Two pictures");
  await page.getByRole("button", { name: "Post", exact: true }).click();

  await expect(visible(page, "The picture was not accepted.")).toBeVisible();
  // Each file to its own link: the API answers in the order it was asked.
  expect(sent.sort((one, two) => one.name.localeCompare(two.name))).toEqual([
    { name: "a", bytes: 100 },
    { name: "b", bytes: RED.buffer.length },
  ]);
  expect(bodies).toEqual([
    {
      caption: "Two pictures",
      images: [
        { content_type: "image/jpeg", size_bytes: 100 },
        { content_type: "image/png", size_bytes: RED.buffer.length },
      ],
    },
  ]);
  expect(asked.filter((one) => one.startsWith("DELETE"))).toEqual([
    `DELETE posts/${ID}`,
  ]);
  // Everything is still there for another try.
  await expect(page.getByLabel("Words")).toHaveValue("Two pictures");
  await expect(page.getByRole("img", { name: /^Your choice/ })).toHaveCount(2);
});

test("eleven pictures are too many", async ({ signedIn: page, account }) => {
  await makeProfile(account, "musician", "Asha Test");
  await page.goto("/create");
  await page
    .getByLabel("Choose pictures")
    .setInputFiles(Array.from({ length: 11 }, () => RED));
  await expect(visible(page, "10 pictures are the most.")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Your choice/ })).toHaveCount(10);
});

test("a post is checked, then everybody can see it, like it and answer", async ({
  signedIn: page,
  account,
  browser,
}, info) => {
  test.skip(
    Boolean(process.env.CI) || info.project.name === "phone",
    "needs a storage key",
  );
  const me = await makeProfile(account, "musician", "Asha Test");
  await page.goto("/create");
  await page.getByLabel("Choose pictures").setInputFiles([RED, RED]);
  await page.getByLabel("Words").fill("Red, twice");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/[\w-]{36}$/);
  await expect(page.getByRole("button", { name: "Like, 0 likes" })).toBeVisible(
    {
      timeout: 30_000,
    },
  );
  const address = page.url();

  const others = await another(page);
  await makeProfile(others.account, "musician", "Ravi Test");
  await others.page.goto(address);
  await expect(
    others.page.getByRole("img", { name: "Picture 1 of 2 by Asha Test" }),
  ).toBeVisible();
  await others.page.getByRole("button", { name: /^Like/ }).click();
  await expect(
    others.page.getByRole("button", { name: "Like, 1 like" }),
  ).toHaveAttribute("aria-pressed", "true");
  await others.page.getByLabel("Your comment").fill("So red!");
  await others.page
    .getByRole("button", { name: "Comment", exact: true })
    .click();
  await expect(visible(others.page, "So red!")).toBeVisible();
  await expect(others.page.getByLabel("Your comment")).toHaveValue("");
  await expect(
    others.page.getByRole("button", { name: "Delete this post" }),
  ).toBeHidden();

  // The author of a post may remove what others say under it.
  await page.reload();
  await page.getByRole("button", { name: "Delete this comment" }).click();
  await expect(page.getByText("So red!")).toBeHidden();

  // The form is empty again for the next post.
  await page.getByRole("link", { name: "Post", exact: true }).click();
  await expect(page.getByLabel("Words").filter({ visible: true })).toHaveValue(
    "",
  );

  await page.goto(address);
  await page.getByRole("button", { name: "Delete this post" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page).toHaveURL(`/@${me.handle}`);
  await expect(visible(page, "Nothing yet.")).toBeVisible();
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(address);
  await expect(
    visitor.getByRole("heading", { name: "Wrong venue" }),
  ).toBeVisible();
  await expect(
    ask(account, "GET", `/v1/posts/${address.split("/").pop()}`),
  ).rejects.toThrow();
});

test("its author is told why nobody sees a post", async ({
  signedIn: page,
  account,
}) => {
  const me = await makeProfile(account, "musician", "Asha Test");
  await page.route(`${API}/v1/posts/${ID}`, (route) =>
    route.fulfill({
      headers: CORS,
      json: {
        id: ID,
        author_profile_id: me.id,
        caption: "Hidden",
        status: "rejected",
        images: [
          {
            id: ID,
            status: "rejected",
            reject_reason: "moderation",
            sizes: [],
          },
        ],
        created_at: new Date().toISOString(),
        published_at: null,
      },
    }),
  );
  await page.goto(`/posts/${ID}`);
  await expect(
    visible(page, /can’t be shown here, so nobody else sees this post/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Like/ })).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Delete this post" }),
  ).toBeVisible();
});
