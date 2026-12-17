# Rules

Every rule that odonckers repositories follow, where it came from, and what enforces it.
A check beats a sentence: when a rule can be checked by a tool, the tool is the rule and this row points to it.
Rules that no tool can check are carried by the `owen-mode` skill in [`plugins/owen`](plugins/owen/skills/owen-mode/SKILL.md).

Sources: the agent files of berean, domestic-ui, redline, tty3 and TextorHQ/mordant in December 2026, and Owen's answers to a short interview on December 16, 2026.
A project adds its own rules in its AGENTS.md. It never restates these.

## Git and pull requests

| Rule | Source | Enforced by |
| --- | --- | --- |
| Commit headers and pull request titles follow [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/), lowercase, at most 100 characters | All five repos | [`scripts/commit-lint.mjs`](scripts/commit-lint.mjs) in the [Conventions workflow](.github/workflows/conventions.yml) |
| Squash merge only, so the pull request title becomes the commit on `main` | domestic-ui, redline | `owen-mode`. Squash-only repository settings in odonckers/infra are planned |
| Never push to `main`. Work goes through a pull request | domestic-ui, mordant | `owen-mode`. A branch ruleset per repository in odonckers/infra is planned |
| `CHANGELOG.md` is generated from commits with git-cliff and never edited by hand. A Raycast extension is the exception: the Store requires its own format, written by hand | domestic-ui, redline, mordant, botd-raycast | [`templates/cliff.toml`](templates/cliff.toml) and review. Raycast format: [`scripts/raycast-store.mjs`](scripts/raycast-store.mjs) |
| No tags, releases or breaking changes without the maintainer's go-ahead | domestic-ui, mordant | `owen-mode` |

## Shared files and dependencies

| Rule | Source | Enforced by |
| --- | --- | --- |
| One `.editorconfig`: UTF-8, LF, final newline, two spaces, four for Rust, Swift, Kotlin, Java, Python and C# | berean, domestic-ui, redline (three different copies) | [`shared/.editorconfig`](shared/.editorconfig) and `sync --check` |
| Pin dependencies to exact versions | Interview | [`shared/.npmrc`](shared/.npmrc) (`save-exact`) for Node repos and `sync --check`. Lockfile and action SHA checks are planned |
| Prefer the standard library. A new dependency says in its pull request why it earns its place | Interview | `owen-mode` |

## Code

| Rule | Source | Enforced by |
| --- | --- | --- |
| Tests check behavior through the public surface, never internals | Interview | `owen-mode` |
| Write the failing test first when a test is cheap | Interview | `owen-mode` |
| Drive anything a user sees live before merge, with the project's verify skill or screenshots | Interview, berean, mordant | `owen-mode` and each project's verify skill |
| Few comments. Names and types explain the code. A comment says why, never what | Interview | `owen-mode`, through pstack's no-comments review |
| Public APIs have doc comments | Interview | `owen-mode`. Missing-docs lints per stack are planned |
| No repository-wide limits on file or function size. A project may set its own | Interview | Nothing: judgment |
| Use [ael](https://ael.sh) where it supports the repository's languages: a committed `.ael/` spec, `ael contract` before editing a file and `ael check` after | Interview, tty3, mordant | `owen-mode` and `ael check` in the project's CI |
| Docs that describe behavior change in the same pull request as the code | domestic-ui, redline | `owen-mode` |
| Local-first: no telemetry, and nothing leaves the user's machine unless they set it up | tty3, mordant | `owen-mode` |

## Raycast extensions

| Rule | Source | Enforced by |
| --- | --- | --- |
| Manifest, icon, CHANGELOG, assets and README follow the Store's [guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store) where a tool can check them | botd-raycast's first Store pull request, raycast/extensions#35440 | [`scripts/raycast-store.mjs`](scripts/raycast-store.mjs) `check` in the [Raycast Store workflow](.github/workflows/raycast-store.yml) |
| Three to six 2000×1250 screenshots in `metadata/`, from Raycast's Capture Window, before publishing | raycast/extensions#35440 went up with none | `check --publish` in the Raycast Store workflow, and the `raycast-store` skill for taking them |
| Store wording: description and titles in the Store's style, README and CHANGELOG updated with each feature | Raycast's guidelines | The `raycast-store` skill |
| The Store pull request's description, screenshots and checklist are filled in by CI. The "tested in Raycast" box is ticked only on the maintainer's word | Owen, December 17, 2026 | `update-pr` in the Raycast Store workflow, from its `tested` input |

## Agent files

| Rule | Source | Enforced by |
| --- | --- | --- |
| `AGENTS.md` holds the project's own rules and links here. `CLAUDE.md` says `See AGENTS.md` | redline, mordant | `owen-mode` |
| Public agent files hold contributor details only: stack, layout, commands, tests, commit style | All five repos | `owen-mode` and review |
