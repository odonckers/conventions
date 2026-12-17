#!/usr/bin/env node
// Checks a Raycast extension against the parts of the Store guidelines a tool
// can check, and fills in the raycast/extensions pull request that `ray
// publish` opens.
//
//   node scripts/raycast-store.mjs check [--publish] <extension-dir>
//   node scripts/raycast-store.mjs pr-body [--tested] [--screenshot-base <url>] <extension-dir>
//   node scripts/raycast-store.mjs update-pr [--tested] <extension-dir>
//
// Guidelines: https://developers.raycast.com/basics/prepare-an-extension-for-store
// update-pr reads GITHUB_ACCESS_TOKEN, the token `ray publish` uses.

import { access, readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CATEGORIES = [
  "Applications", "Communication", "Data", "Design Tools", "Developer Tools", "Documentation",
  "Finance", "Fun", "Media", "News", "Productivity", "Security", "System", "Web", "Other",
];
export const SCREENSHOT = { width: 2000, height: 1250 };
export const ICON = { width: 512, height: 512 };
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOTS = 6;
const CHANGELOG_HEADING = /^## \[[^\]]+\] - (\{PR_MERGE_DATE\}|\d{4}-\d{2}-\d{2})$/;

const exists = (path) => access(path).then(() => true, () => false);

/** Width and height of a PNG, or null when the bytes are not a PNG. */
export function pngSize(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || signature.some((b, i) => bytes[i] !== b)) return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function filesUnder(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true }).catch(() => []);
  return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath ?? e.path, e.name));
}

/** Screenshots in metadata/, sorted by name, as paths relative to the extension. */
export async function screenshots(dir) {
  const files = await filesUnder(join(dir, "metadata"));
  return files.filter((f) => extname(f) === ".png").map((f) => relative(dir, f)).sort();
}

/**
 * Checks an extension. Returns { errors, warnings }, each a list of sentences.
 * With publish, too few screenshots is an error instead of a warning.
 */
export async function check(dir, { publish = false } = {}) {
  const errors = [];
  const warnings = [];
  const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));

  if (!manifest.author) errors.push("package.json needs `author`: your Raycast username.");
  if (manifest.license !== "MIT") errors.push("package.json `license` must be MIT.");
  if (!(await exists(join(dir, "package-lock.json")))) errors.push("Commit package-lock.json; the Store builds with npm.");

  const categories = manifest.categories ?? [];
  if (categories.length === 0) errors.push("package.json needs at least one category.");
  for (const c of categories) {
    if (!CATEGORIES.includes(c)) errors.push(`Category "${c}" is not one of Raycast's: ${CATEGORIES.join(", ")}.`);
  }

  describe("The extension", manifest.description, errors, warnings);
  for (const item of [...(manifest.commands ?? []), ...(manifest.tools ?? [])]) {
    describe(`"${item.title}"`, item.description, errors, warnings, { lengthRule: false });
  }
  for (const command of manifest.commands ?? []) {
    if (/^(a|an|the)\s/i.test(command.title ?? "")) {
      errors.push(`Command title "${command.title}" starts with an article. Use "<Verb> <Noun>" or "<Noun>".`);
    }
    if (command.subtitle && command.subtitle === command.title) {
      errors.push(`Command "${command.title}" repeats its title as its subtitle. Drop the subtitle.`);
    }
  }

  for (const icon of [manifest.icon, ...(manifest.commands ?? []).map((c) => c.icon)].filter(Boolean)) {
    for (const name of [icon, icon.replace(/\.png$/, "@dark.png")]) {
      const path = join(dir, "assets", name);
      if (name !== icon && !(await exists(path))) continue;
      const size = pngSize(await readFile(path).catch(() => Buffer.alloc(0)));
      if (!size) errors.push(`Icon assets/${name} is missing or not a PNG.`);
      else if (size.width !== ICON.width || size.height !== ICON.height) {
        errors.push(`Icon assets/${name} is ${size.width}×${size.height}; it must be ${ICON.width}×${ICON.height}.`);
      }
    }
  }

  await checkChangelog(dir, errors);
  await checkScreenshots(dir, publish ? errors : warnings, errors);
  await checkAssets(dir, manifest, errors);
  await checkReadme(dir, errors);
  return { errors, warnings };
}

function describe(what, description, errors, warnings, { lengthRule = true } = {}) {
  if (!description) {
    errors.push(`${what} needs a description.`);
    return;
  }
  if (!description.endsWith(".")) errors.push(`${what}'s description must end with a period: "${description}"`);
  if (/raycast extension|extension (for|to) /i.test(description)) {
    errors.push(`${what}'s description must say what it does, not that it is an extension: "${description}"`);
  }
  if (lengthRule && (description.length < 50 || description.length > 155)) {
    warnings.push(`${what}'s description is ${description.length} characters; the Store asks for about 50 to 155.`);
  }
}

async function checkChangelog(dir, errors) {
  const text = await readFile(join(dir, "CHANGELOG.md"), "utf8").catch(() => null);
  if (text === null) {
    errors.push("Add CHANGELOG.md with entries like `## [Title] - {PR_MERGE_DATE}`.");
    return;
  }
  const headings = text.split("\n").filter((line) => line.startsWith("## "));
  if (headings.length === 0) errors.push("CHANGELOG.md has no `## [Title] - {PR_MERGE_DATE}` entry.");
  for (const heading of headings) {
    if (!CHANGELOG_HEADING.test(heading)) {
      errors.push(`CHANGELOG.md heading "${heading}" must read \`## [Title] - {PR_MERGE_DATE}\` or end in a YYYY-MM-DD date.`);
    }
  }
}

async function checkScreenshots(dir, countProblems, errors) {
  const shots = await screenshots(dir);
  if (shots.length < MIN_SCREENSHOTS) {
    countProblems.push(
      `metadata/ has ${shots.length} screenshot(s); add at least ${MIN_SCREENSHOTS} with Raycast's Capture Window command and "Save to Metadata".`,
    );
  }
  if (shots.length > MAX_SCREENSHOTS) errors.push(`metadata/ has ${shots.length} screenshots; the Store shows at most ${MAX_SCREENSHOTS}.`);
  for (const shot of shots) {
    const size = pngSize(await readFile(join(dir, shot)));
    if (!size || size.width !== SCREENSHOT.width || size.height !== SCREENSHOT.height) {
      const got = size ? `${size.width}×${size.height}` : "not a PNG";
      errors.push(`${shot} is ${got}; Store screenshots are ${SCREENSHOT.width}×${SCREENSHOT.height} PNGs from Capture Window.`);
    }
  }
}

async function checkAssets(dir, manifest, errors) {
  const assets = (await filesUnder(join(dir, "assets"))).map((f) => relative(join(dir, "assets"), f));
  if (assets.length === 0) return;
  const sources = await Promise.all(
    (await filesUnder(join(dir, "src"))).filter((f) => /\.(tsx?|jsx?|json)$/.test(f)).map((f) => readFile(f, "utf8")),
  );
  const haystack = [JSON.stringify(manifest), ...sources].join("\n");
  for (const asset of assets) {
    const darkOf = asset.replace(/@dark(\.\w+)$/, "$1");
    if (!haystack.includes(asset) && !(darkOf !== asset && haystack.includes(darkOf))) {
      errors.push(`assets/${asset} is not used by the extension. Remove it, or move README media to media/.`);
    }
  }
}

async function checkReadme(dir, errors) {
  const text = await readFile(join(dir, "README.md"), "utf8").catch(() => "");
  const targets = [...text.matchAll(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)|<img[^>]+src="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  for (const target of targets) {
    if (/^[a-z]+:/i.test(target)) continue;
    const path = target.replace(/^\.\//, "");
    if (!path.startsWith("media/") && !path.startsWith("metadata/")) {
      errors.push(`README image ${target} must live in media/ (or be a metadata/ screenshot), not ${path.split("/")[0]}/.`);
    }
  }
}

const CHECKLIST = [
  ["guidelines", "I read the [extension guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store)"],
  ["publishing", "I read the [documentation about publishing](https://developers.raycast.com/basics/publish-an-extension)"],
  ["tested", "I ran `npm run build` and [tested this distribution build in Raycast](https://developers.raycast.com/basics/prepare-an-extension-for-store#metadata-and-configuration)"],
  ["assets", "I checked that files in the `assets` folder are used by the extension itself"],
  ["readme", "I checked that assets used in the `README` are located outside the metadata folder if they were not generated with our [metadata tool](https://developers.raycast.com/basics/prepare-an-extension-for-store#how-to-use-it)"],
];

/** The newest CHANGELOG.md entry: its title and its body. */
export async function latestChange(dir) {
  const text = await readFile(join(dir, "CHANGELOG.md"), "utf8").catch(() => "");
  const [, title, body = ""] = text.match(/^## \[([^\]]+)\][^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m) ?? [];
  return title ? { title, body: body.trim() } : null;
}

/**
 * The raycast/extensions pull request body, in the shape of its template.
 * Every box but "tested" is ticked because `check` enforces it; "tested" is
 * the maintainer's word that they ran the distribution build in Raycast.
 */
export async function prBody(dir, { tested = false, screenshotBase = null } = {}) {
  const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
  const change = await latestChange(dir);
  const lines = ["## Description", "", manifest.description, ""];

  if (manifest.commands?.length) {
    lines.push("| Command | What it does |", "| --- | --- |");
    for (const c of manifest.commands) lines.push(`| ${c.title} | ${c.description} |`);
    lines.push("");
  }
  if (manifest.tools?.length) {
    lines.push(`Raycast AI tools: ${manifest.tools.map((t) => t.title).join(", ")}.`, "");
  }
  if (change) lines.push(`### ${change.title}`, "", change.body, "");

  lines.push("## Screencast", "");
  const shots = await screenshots(dir);
  if (shots.length === 0) lines.push("No screenshots yet.");
  for (const shot of shots) {
    lines.push(screenshotBase ? `![${shot}](${screenshotBase}/${shot}?raw=true)` : `- \`${shot}\``);
  }
  lines.push("", "## Checklist", "");
  for (const [key, text] of CHECKLIST) lines.push(`- [${key !== "tested" || tested ? "x" : " "}] ${text}`);
  return `${lines.join("\n")}\n`;
}

async function github(path, token, init = {}) {
  const res = await fetch(`https://api.github.com/${path}`, {
    ...init,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`GitHub ${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

/** Finds the open raycast/extensions pull request for this extension and rewrites its body. */
export async function updatePr(dir, { tested = false, token }) {
  const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
  const { login } = await github("user", token);
  const q = encodeURIComponent(`repo:raycast/extensions is:pr is:open author:${login} in:title "${manifest.title}"`);
  const { items } = await github(`search/issues?q=${q}`, token);
  const matches = [];
  for (const item of items) {
    const pr = await github(`repos/raycast/extensions/pulls/${item.number}`, token);
    const files = await github(`repos/raycast/extensions/pulls/${item.number}/files?per_page=100`, token);
    if (files.some((f) => f.filename.startsWith(`extensions/${manifest.name}/`))) matches.push(pr);
  }
  if (matches.length !== 1) {
    throw new Error(`Expected one open pull request for extensions/${manifest.name}, found ${matches.length}.`);
  }
  const [pr] = matches;
  const base = `https://github.com/${pr.head.repo.full_name}/blob/${pr.head.sha}/extensions/${manifest.name}`;
  const body = await prBody(dir, { tested, screenshotBase: base });
  await github(`repos/raycast/extensions/pulls/${pr.number}`, token, { method: "PATCH", body: JSON.stringify({ body }) });
  return { url: pr.html_url, body };
}

async function main(argv) {
  const [command, ...rest] = argv;
  const flag = (name) => rest.includes(name);
  const value = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : null);
  const dir = rest.filter((arg, i) => !arg.startsWith("--") && !rest[i - 1]?.startsWith("--screenshot")).pop();
  if (!dir || !["check", "pr-body", "update-pr"].includes(command)) {
    console.error("usage: raycast-store.mjs check [--publish] <dir> | pr-body [--tested] [--screenshot-base <url>] <dir> | update-pr [--tested] <dir>");
    return 2;
  }
  const root = resolve(dir);

  if (command === "check") {
    const { errors, warnings } = await check(root, { publish: flag("--publish") });
    for (const w of warnings) console.log(`warning: ${w}`);
    for (const e of errors) console.error(`error: ${e}`);
    if (errors.length === 0) console.log("Store check passed.");
    return errors.length > 0 ? 1 : 0;
  }
  if (command === "pr-body") {
    process.stdout.write(await prBody(root, { tested: flag("--tested"), screenshotBase: value("--screenshot-base") }));
    return 0;
  }
  const token = process.env.GITHUB_ACCESS_TOKEN;
  if (!token) {
    console.error("update-pr needs GITHUB_ACCESS_TOKEN.");
    return 2;
  }
  const { url, body } = await updatePr(root, { tested: flag("--tested"), token });
  console.log(`Updated ${url}\n\n${body}`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
