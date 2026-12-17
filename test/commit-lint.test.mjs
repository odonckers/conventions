import assert from "node:assert/strict";
import { test } from "node:test";
import { lintHeader } from "../scripts/commit-lint.mjs";

test("accepts lowercase conventional headers", () => {
  for (const header of [
    "fix(nav): keep the marker on aria-current",
    "feat!: drop node 20",
    "docs: explain the TUI keymap",
    "ci(deps/actions): pin checkout by sha",
  ]) {
    assert.deepEqual(lintHeader(header), [], header);
  }
});

test("ignores merge commits", () => {
  assert.deepEqual(lintHeader("Merge branch 'main' into feat/x"), []);
});

// Headers that landed on odonckers/domestic-ui main before it adopted these rules.
test("rejects real past mistakes", () => {
  for (const header of [
    "Docs: header diagram per element and pattern page (#30)",
    "Adopt the gridlines alignment skill and fix three edge misses (#33)",
    "Base: calmer heading scale and stacked-heading spacing; square accent edges (#26)",
  ]) {
    assert.notDeepEqual(lintHeader(header), [], header);
  }
});

test("rejects an uppercase description, a bad scope and an overlong header", () => {
  assert.match(lintHeader("fix: Keep the marker")[0], /lowercase letter/);
  assert.match(lintHeader("fix(Nav): keep the marker")[0], /scope "Nav"/);
  assert.match(lintHeader(`fix: ${"a".repeat(100)}`)[0], /limit is 100/);
});
