// Turns the backend's API description into types: npm run contracts
//
//   backend.json (which commit) --> contracts/openapi there --> src/api/schema/*.ts
//
// The result is committed, so that a build needs nothing from GitHub. The checks run this
// again and fail if anything differs.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";

const FILES = [
  "auth",
  "chat",
  "concert",
  "feed",
  "moderation",
  "notification",
  "opportunity",
  "profile",
  "search",
  "social",
];
const { repository, commit } = JSON.parse(
  await readFile("backend.json", "utf8"),
);
const from = `https://raw.githubusercontent.com/${repository}/${commit}/contracts/openapi`;
const here = join(tmpdir(), `frikkinwave-contracts-${commit}`);
const to = "src/api/schema";

await mkdir(here, { recursive: true });
await Promise.all(
  [...FILES, "common"].map(async (name) => {
    const answer = await fetch(`${from}/${name}.yaml`);
    if (!answer.ok)
      throw new Error(`${name}.yaml at ${commit}: ${answer.status}`);
    await writeFile(join(here, `${name}.yaml`), await answer.text());
  }),
);
await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
for (const name of FILES) {
  const types = await openapiTS(pathToFileURL(join(here, `${name}.yaml`)));
  await writeFile(
    join(to, `${name}.ts`),
    `// Made by npm run contracts. Do not edit.\n\n${astToString(types)}`,
  );
}
console.log(`Types for ${FILES.length} APIs at ${commit.slice(0, 7)}`);
