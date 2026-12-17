import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { check, prBody } from "../scripts/raycast-store.mjs";

function png(width, height) {
  const bytes = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

// odonckers/botd-raycast as it was sent to raycast/extensions#35440: no
// screenshots in metadata/, and every box of the checklist left for a person.
async function botdRaycast({ shots = 0 } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "raycast-"));
  await mkdir(join(dir, "assets"));
  await mkdir(join(dir, "src"));
  await writeFile(join(dir, "package.json"), JSON.stringify({
    name: "botd",
    title: "botd",
    description: "Talk to your botd sessions, start new ones and answer their decisions from Raycast and Raycast AI.",
    icon: "botd.png",
    author: "owen_donckers",
    categories: ["Developer Tools", "Productivity"],
    license: "MIT",
    commands: [{ name: "sessions", title: "Sessions", subtitle: "botd", description: "List botd's sessions.", mode: "view" }],
    tools: [{ name: "list-sessions", title: "List Sessions", description: "Lists botd's sessions." }],
  }));
  await writeFile(join(dir, "package-lock.json"), "{}");
  await writeFile(join(dir, "assets", "botd.png"), png(512, 512));
  await writeFile(join(dir, "src", "sessions.tsx"), "export default function Command() {}\n");
  await writeFile(join(dir, "CHANGELOG.md"), "# botd Changelog\n\n## [Initial Version] - {PR_MERGE_DATE}\n\n- Browse sessions.\n");
  await writeFile(join(dir, "README.md"), "# botd\n");
  if (shots > 0) await mkdir(join(dir, "metadata"));
  for (let i = 1; i <= shots; i++) await writeFile(join(dir, "metadata", `botd-${i}.png`), png(2000, 1250));
  return dir;
}

test("publishing without screenshots fails, and a pull request check only warns", async () => {
  const dir = await botdRaycast();
  const pr = await check(dir);
  assert.deepEqual(pr.errors, []);
  assert.match(pr.warnings.join("\n"), /0 screenshot/);
  const publish = await check(dir, { publish: true });
  assert.match(publish.errors.join("\n"), /0 screenshot/);
});

test("three Capture Window screenshots pass the publish check", async () => {
  const dir = await botdRaycast({ shots: 3 });
  assert.deepEqual((await check(dir, { publish: true })).errors, []);
});

test("a screenshot at the wrong size, an unused asset and a README image in assets fail", async () => {
  const dir = await botdRaycast({ shots: 3 });
  await writeFile(join(dir, "metadata", "botd-4.png"), png(1440, 900));
  await writeFile(join(dir, "assets", "demo.gif"), "gif");
  await writeFile(join(dir, "README.md"), "# botd\n\n![demo](assets/demo.gif)\n");
  const { errors } = await check(dir, { publish: true });
  assert.equal(errors.length, 3);
  assert.match(errors[0], /botd-4\.png is 1440×900/);
  assert.match(errors[1], /assets\/demo\.gif is not used/);
  assert.match(errors[2], /must live in media\//);
});

test("manifest text that breaks the Store's style fails", async () => {
  const dir = await botdRaycast();
  const manifest = {
    name: "x", title: "x", icon: "botd.png", author: "a", license: "MIT", categories: ["Dev Tools"],
    description: "A Raycast extension to manage botd",
    commands: [{ name: "s", title: "The Sessions", subtitle: "The Sessions", description: "Sessions.", mode: "view" }],
  };
  await writeFile(join(dir, "package.json"), JSON.stringify(manifest));
  await writeFile(join(dir, "CHANGELOG.md"), "## 1.0.0\n");
  const text = (await check(dir)).errors.join("\n");
  for (const want of [/Dev Tools/, /end with a period/, /not that it is an extension/, /starts with an article/, /repeats its title/, /## 1\.0\.0/]) {
    assert.match(text, want);
  }
});

test("the pull request body describes the extension and ticks only what was checked", async () => {
  const dir = await botdRaycast({ shots: 3 });
  const body = await prBody(dir, { screenshotBase: "https://github.com/o/extensions/blob/abc/extensions/botd" });
  assert.match(body, /^## Description\n\nTalk to your botd sessions/);
  assert.match(body, /\| Sessions \| List botd's sessions\. \|/);
  assert.match(body, /### Initial Version\n\n- Browse sessions\./);
  assert.match(body, /!\[metadata\/botd-1\.png\]\(https:\/\/github\.com\/o\/extensions\/blob\/abc\/extensions\/botd\/metadata\/botd-1\.png\?raw=true\)/);
  assert.match(body, /- \[ \] I ran `npm run build`/);
  assert.equal(body.match(/- \[x\]/g).length, 4);
  assert.match(await prBody(dir, { tested: true }), /- \[x\] I ran `npm run build`/);
});
