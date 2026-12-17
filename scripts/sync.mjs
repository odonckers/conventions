#!/usr/bin/env node
// Copies the shared files into a repository. With --check, writes nothing and
// exits 1 when a repository's copy differs from the shared one.
//
//   node scripts/sync.mjs [--check] <repo-dir>

import { access, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SHARED = join(dirname(fileURLToPath(import.meta.url)), "..", "shared");

const exists = (path) => access(path).then(() => true, () => false);

// Each managed file and the repositories it applies to.
export const MANAGED = [
  { file: ".editorconfig", appliesTo: async () => true },
  { file: ".npmrc", appliesTo: (repo) => exists(join(repo, "package.json")) },
];

export async function sync(repo, { check = false } = {}) {
  const drifted = [];
  for (const { file, appliesTo } of MANAGED) {
    if (!(await appliesTo(repo))) continue;
    const want = await readFile(join(SHARED, file), "utf8");
    const have = await readFile(join(repo, file), "utf8").catch(() => null);
    if (have === want) continue;
    drifted.push(file);
    if (!check) await writeFile(join(repo, file), want);
  }
  return drifted;
}

async function main(argv) {
  const check = argv.includes("--check");
  const repo = argv.find((arg) => !arg.startsWith("--"));
  if (!repo) {
    console.error("usage: sync.mjs [--check] <repo-dir>");
    return 2;
  }
  const drifted = await sync(resolve(repo), { check });
  if (!check) {
    for (const file of drifted) console.log(`wrote ${file}`);
    return 0;
  }
  for (const file of drifted) {
    console.error(`${file} differs from odonckers/conventions shared/${file}.`);
  }
  if (drifted.length > 0) {
    console.error("Run `node scripts/sync.mjs <repo-dir>` from odonckers/conventions to update it.");
    return 1;
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
