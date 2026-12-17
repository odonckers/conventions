# Notes for coding agents

This repository holds the shared rules ([RULES.md](RULES.md)), the files synced into other repositories (`shared/`), the checks (`scripts/`), the reusable workflow (`.github/workflows/conventions.yml`) and the `owen` Claude Code plugin (`plugins/owen`).

- Node.js 22 or later, standard library only. No `package.json`, no dependencies.
- `node --test test/*.test.mjs` runs every test. It must pass.
- This repository follows its own rules: `node scripts/sync.mjs --check .` must pass, so `.editorconfig` stays equal to `shared/.editorconfig`.
- A new check gets a test that fails on a real past mistake from one of the repositories it guards.
- A rule changes in RULES.md, in `owen-mode` when the skill carries it, and in the check, in one pull request.
- Changing a file in `shared/` or the workflow's inputs changes every repository that syncs it. Say so in the pull request.
- Commits and pull request titles: lowercase Conventional Commits. Don't edit CHANGELOG.md.
