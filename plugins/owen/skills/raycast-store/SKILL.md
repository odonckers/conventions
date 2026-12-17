---
name: raycast-store
description: Keep a Raycast extension ready for the Raycast Store. Use when adding or changing a command, AI tool, preference or view in a Raycast extension, when taking its Store screenshots, or when publishing it.
---

# Raycast Store

The Store reviews every change to an extension against its [guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store). Most of them are checked by `scripts/raycast-store.mjs` in odonckers/conventions, which the extension's CI runs through the Raycast Store workflow. Run it before you finish:

```sh
node <conventions clone>/scripts/raycast-store.mjs check <extension>
```

This skill covers what the check can't judge: the words, and the screenshots.

## When you add or change a feature

- **Manifest text** (`package.json`). The extension description is one sentence, about 50 to 155 characters, that starts with what it does and ends with a period. Command titles are `<Verb> <Noun>` or `<Noun>` in Title Case, with no articles. A subtitle names the service, and only when the title doesn't. Command, tool and preference descriptions are one plain sentence each. US English.
- **README.md**. Keep the commands table and the setup steps true to the change. README images go in `media/`, never `assets/`.
- **CHANGELOG.md**. Add an entry at the top in Raycast's format, which the Store requires: `## [Short Title] - {PR_MERGE_DATE}`, then one bullet per user-visible change. Raycast fills in the date when its pull request merges. This file is the one CHANGELOG written by hand: git-cliff doesn't write it.
- **Screenshots**. Retake any `metadata/` screenshot whose view changed, and add one for a new view. Keep three to six.
- **Assets**. Every file in `assets/` must be used by the code or manifest. Delete what the change leaves unused.

## Taking screenshots

Store screenshots are 2000×1250 PNGs from Raycast's own **Capture Window** command. They can't be made in CI: Raycast runs only on macOS. On the maintainer's Mac, by hand or by an agent with computer use there:

1. Start the extension in development mode: `npm run dev`.
2. Give the extension realistic, non-private data to show. Nothing personal, and no other apps in frame.
3. Use one wallpaper for every shot, and one theme (all light or all dark).
4. Open the command, run **Capture Window** (assign it a hotkey in Raycast settings first) and tick **Save to Metadata**. Raycast writes the PNG to `metadata/` at the right size.
5. Name them in the order the Store should show them, such as `<extension>-1.png`, and commit them.

Never resize or edit a screenshot to pass the check. Retake it.

## Publishing

The maintainer runs the extension's Publish workflow by hand from `main`. It runs the check with `--publish` (screenshots required), runs `ray publish` to open or update the raycast/extensions pull request, then rewrites that pull request's description from the manifest and the newest CHANGELOG entry, shows the screenshots, and ticks the checklist boxes the check enforces. The box for testing the distribution build is ticked only when the maintainer sets the workflow's `tested` input, which says they ran `npm run build` and tried the build in Raycast. Never set it for them.
