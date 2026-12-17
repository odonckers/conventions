#!/usr/bin/env node
// Checks commit headers against Conventional Commits 1.0, lowercase.
// https://www.conventionalcommits.org/en/v1.0.0/
//
//   node scripts/commit-lint.mjs --title "<pull request title>"
//   node scripts/commit-lint.mjs --range <base>..<head>

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const TYPES = [
  "build", "chore", "ci", "docs", "feat", "fix",
  "perf", "refactor", "revert", "style", "test",
];
export const MAX_LENGTH = 100;

const HEADER = /^(?<type>[A-Za-z]+)(?:\((?<scope>[^)]*)\))?!?: (?<description>.+)$/;

export function lintHeader(header) {
  if (header.startsWith("Merge ")) return [];
  const match = HEADER.exec(header);
  if (!match) {
    return [`"${header}" is not "type(scope): description", for example "fix(nav): keep the marker".`];
  }
  const { type, scope, description } = match.groups;
  const problems = [];
  if (!TYPES.includes(type)) {
    problems.push(`"${type}" is not a type. Use one of: ${TYPES.join(", ")}.`);
  }
  if (scope !== undefined && !/^[a-z0-9][a-z0-9./-]*$/.test(scope)) {
    problems.push(`scope "${scope}" must be lowercase letters, digits, ".", "/" or "-".`);
  }
  if (/^[A-Z]/.test(description)) {
    problems.push(`start the description with a lowercase letter: "${description}".`);
  }
  if (header.length > MAX_LENGTH) {
    problems.push(`header is ${header.length} characters; the limit is ${MAX_LENGTH}.`);
  }
  return problems;
}

function headersFromRange(range) {
  const out = execFileSync("git", ["log", "--no-merges", "--format=%s", range], { encoding: "utf8" });
  return out.split("\n").filter(Boolean);
}

function main(argv) {
  const [flag, value] = argv;
  let headers;
  if (flag === "--title" && value !== undefined) headers = [value];
  else if (flag === "--range" && value !== undefined) headers = headersFromRange(value);
  else {
    console.error('usage: commit-lint.mjs --title "<title>" | --range <base>..<head>');
    return 2;
  }
  let failed = false;
  for (const header of headers) {
    for (const problem of lintHeader(header)) {
      failed = true;
      console.error(`${header}\n  ${problem}`);
    }
  }
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
