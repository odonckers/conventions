---
name: owen-mode
description: Work in Owen's style on his repositories. Use for /owen-mode, "owen mode", or when asked to follow odonckers/conventions.
disable-model-invocation: true
---

# Owen mode

Load the **pstack:poteto-mode** skill first and follow it. This skill adds only where the user's rules differ or go further. Where they conflict, this skill wins. The repository's own AGENTS.md wins over both.

The full rule list, with sources and checks, is [RULES.md](https://github.com/odonckers/conventions/blob/main/RULES.md). A rule with a check is enforced in CI, so run the check instead of rereading the rule.

## Before you finish

- Run the project's tests and type check. CI runs the shared checks. To run them first, from a clone of odonckers/conventions: `node scripts/sync.mjs --check <repo>`, and in the repo `node <clone>/scripts/commit-lint.mjs --range origin/main..HEAD`.
- Change any docs that describe the behavior in the same pull request.
- Drive a user-visible change through the project's verify skill, or attach screenshots, and say in the pull request what you checked.

## Code

- Tests assert what a caller can observe. Never reach into internals to test.
- When a test is cheap, write it failing first.
- Few comments. Let names and types carry meaning. A comment says why, never what. Run pstack's **no-comments** before review.
- Every public API gets a doc comment.
- Prefer the standard library. Add a dependency only when it clearly earns its place, pin its exact version, and say why in the pull request.
- No size limits apply unless the project sets them. When it does, split the file or function; never raise the limit or disable the lint.
- Where the repository has `.ael/`, run `ael contract <file>` before editing a file and `ael check` after. Changes to `.ael/` need the maintainer's review. Where ael supports the language and there is no spec yet, propose one in an issue.
- Local-first: no telemetry, and nothing leaves the user's machine unless they set it up.

## Git

- Commits and pull request titles: lowercase Conventional Commits, header at most 100 characters.
- Never push to `main`. Squash merge. Never edit `CHANGELOG.md`; the commit is the entry. A Raycast extension is the exception: follow the **raycast-store** skill.
- No tags, releases or breaking changes without the maintainer's go-ahead.
- Follow-up work you notice becomes a new issue, not scope in the current pull request.

## Agent files

- `AGENTS.md` lists only the project's own rules and links to odonckers/conventions. `CLAUDE.md` says `See AGENTS.md`.
- Public agent files hold contributor details only. Never put private notes, personal tools or workflow in them.
