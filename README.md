# conventions

Owen's coding style and preferences, written down and encoded for people and agents.
[RULES.md](RULES.md) lists every rule, where it came from, and the check or skill that enforces it.

## Use it in a repository

1. Copy the shared files in, from a clone of this repository:

   ```sh
   node scripts/sync.mjs ../your-repo
   ```

2. Call the shared checks from the repository's CI, pinned to a commit of this repository:

   ```yaml
   jobs:
     conventions:
       uses: odonckers/conventions/.github/workflows/conventions.yml@<sha>
       with:
         ref: <sha>
   ```

   The workflow fails when a shared file drifts, and lints the pull request title and its commits.

3. Point the agent file at this repository. `AGENTS.md` keeps only the project's own rules and says: "Follow [odonckers/conventions](https://github.com/odonckers/conventions)."

4. Install the `owen` plugin in Claude Code for the `/owen-mode` skill, which builds on pstack's poteto-mode:

   ```
   /plugin install owen --marketplace odonckers/conventions
   ```

   To offer it to everyone who opens the repository, add this to its `.claude/settings.json`:

   ```json
   {
     "extraKnownMarketplaces": {
       "odonckers": { "source": { "source": "github", "repo": "odonckers/conventions" } }
     },
     "enabledPlugins": { "owen@odonckers": true }
   }
   ```

5. For a Raycast extension, call the Raycast Store workflow too: from CI to check the extension against the Store guidelines, and from a hand-run Publish workflow with `publish: true` to send it to the Store and fill in its pull request. See the comment at the top of [`raycast-store.yml`](.github/workflows/raycast-store.yml) and the `raycast-store` skill.

## Layout

| Path | What it holds |
| --- | --- |
| `RULES.md` | The rules, their sources and what enforces each |
| `shared/` | Files that `scripts/sync.mjs` copies into repositories and `--check` compares |
| `scripts/` | The sync and commit-lint checks. Node.js standard library only |
| `.github/workflows/conventions.yml` | The reusable workflow other repositories call |
| `.github/workflows/raycast-store.yml` | The reusable Store check and publish workflow for Raycast extensions |
| `templates/` | Starting points a repository copies once and then owns, such as `cliff.toml` |
| `plugins/owen/` | The `owen` Claude Code plugin with the `owen-mode` and `raycast-store` skills |
