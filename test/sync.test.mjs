import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { sync } from "../scripts/sync.mjs";

const shared = (file) => readFile(new URL(`../shared/${file}`, import.meta.url), "utf8");
const repo = () => mkdtemp(join(tmpdir(), "conventions-"));

// odonckers/domestic-ui's .editorconfig as it stood when this repo started.
test("check reports a drifted copy and leaves it alone", async () => {
  const dir = await repo();
  const fixture = new URL("fixtures/domestic-ui.editorconfig", import.meta.url);
  await copyFile(fixture, join(dir, ".editorconfig"));
  assert.deepEqual(await sync(dir, { check: true }), [".editorconfig"]);
  assert.equal(await readFile(join(dir, ".editorconfig"), "utf8"), await readFile(fixture, "utf8"));
});

test("sync writes the shared copy, then check passes", async () => {
  const dir = await repo();
  assert.deepEqual(await sync(dir), [".editorconfig"]);
  assert.equal(await readFile(join(dir, ".editorconfig"), "utf8"), await shared(".editorconfig"));
  assert.deepEqual(await sync(dir, { check: true }), []);
});

test(".npmrc is managed only in repos with a package.json", async () => {
  const plain = await repo();
  assert.deepEqual(await sync(plain), [".editorconfig"]);

  const node = await repo();
  await writeFile(join(node, "package.json"), "{}\n");
  assert.deepEqual(await sync(node), [".editorconfig", ".npmrc"]);
  assert.equal(await readFile(join(node, ".npmrc"), "utf8"), await shared(".npmrc"));
});
