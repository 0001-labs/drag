# Drag

> **Read first:** `/Users/joachim/.agents/harness-instructions.md` (harness instructions), `/Users/joachim/0001/AGENTS.md` (0001). This file wins where they differ.

Ezo list: [`18PZXO`](https://ezo.gs/18PZXO) (Drag), where this project's documentation lives.

Drag is the framework-neutral TypeScript drag library, with documentation at https://dr.0001.dev and Play, an Ezo board on Drag and on @hello-pangea/dnd to compare them, on the documentation's front page (`play/`, mounted by `docs/src/components/Play.tsx`; `/playground/` redirects there). Call it Play, never playground. Product code: `DRAG`, as recorded in System. Its independent public repository is `0001-labs/Drag`; work on main and keep commits scoped to Drag.

## System parts

System node: `drag` ([map](https://sy.0001.dev/system?focus=drag)). Selected requirements: `documentation`, `sharing`, `ds1`, `platform-web`, `stack-cloudflare`. Read their guides and dependencies through the studio selection workflow.

- Edit and publish [Drag documentation](https://dr.0001.dev) in the [Consistency editor](https://consistency.site/?open=43KTNU). Play keeps its runtime and the existing HTTPS address. The former static source is recoverable from Git commit dd29eda.
- This is a public static library site: no sign-in, accounts, backend, payments or personal data. Support and licensing point to the public repository. Per the explicit documentation design decision, omit site legal links from this static library docs footer. Feature flags do not apply to complete static documentation.
- Docs describe the source of the latest release. A docs deployment is not a package release or a public-source push.

## Checks and release

Run `vp run check` and `vp run build`, then `vp run bombadil` for the interaction fixtures.

Verify docs edits on https://dr.0001.dev, including Play and its assets.

**Release immediately.** Before pushing main, run `sha=$(git rev-parse HEAD)` and `git push origin "${sha}:refs/tags/ci/$sha"`. Wait for GitHub’s required `Test` check on that commit to pass, then `git push origin "${sha}:refs/heads/main"` and remove the temporary tag with `git push origin ":refs/tags/ci/$sha"`. Repeat for a release commit. Only `v*` tags publish to npm.

Run `vp run release patch --dry-run` from a clean `main` to check, build and pack the proposed version locally. Drop `--dry-run` to commit the version locally and push a tag containing the npm archive and its publish workflow. GitHub Actions publishes that archive through npm trusted publishing. Watch the workflow and confirm the version with `npm view`. Use `current` to retry a failed push of a prepared release. Rerun a failed workflow from GitHub Actions. Drag releases go to `latest`.

## One settle per drop

A reorder must land directly in its final grid-aligned layout once. Resolve destination membership, wrapping, sizing and spacing before measuring the landing target; do not land in a provisional position and then reposition after committing. Adapters that change layout on drop use `prepareDrop` to commit and return the final authored element before the existing overlay settles. One owner animates the handoff; cancellation and reduced motion must leave correct final geometry without a second correction.

The landing and every sibling are measured where the commit drew them before anything is set sliding: an item dropped while its list is still on its way lands where it rests, a list that slides carries its items with it (an item slides only as far as it stands off from its list), and a sibling's resting place counts the slide of anything it stands in. A prepared drop is checked once more a frame after the drag ends, so a page that moves a sibling during the landing or in its own redraw is reported as a `drop` move too.

Siblings move once per change of place. At lift the engine measures each list's flow (`src/flow.ts`: starts, sizes, margins, gap, collapsing block margins) and checks it draws the list where the page did; where it holds, siblings shift straight to where the dropped order will draw them. Where it does not (wrapping rows, multi-column grids, spacing that depends on position), the uniform room remains. A block carried out of a nested list leaves its room behind: every list holding that list (same axis) closes up behind it while it is away, and a list item inside another of the same list moves only by what its own place changes, never again with the item around it. `onMovement` reports every sibling move: `drag` while carried, `drop` for any move after release, which is a second movement and a bug in the prediction or the page.

## A drag always ends

Nothing stays lifted, whatever the page or the pointer does: `prepareDrop` throwing or rejecting ends the drag as a cancel and raises the error through `reportError`; a mouse moving with no button down (released out of sight) drops the press and sends a carried item home; a pointer pressed during a keyboard carry puts the item back; a press during the landing lands the drop at once and is handled as a new press; a cancel with the button still down swallows the click of the release.

## The preview is the item as drawn

`cloneForPreview` writes each element's resolved standard properties onto its copy; custom properties are written on the item, and inside it only where something still reads them (a custom element, an element with `::before` or `::after`) and only where they differ from the item's. Subtrees with `display: none` are skipped. A component the page has no definition for (made in another window and adopted, as in Consistency's canvas) is copied with its shadow tree as it stands; one the page defines draws itself. Scroll offsets and canvas pictures are carried over. `onPreview` gives the page the last word (Consistency takes its selection marks off). Scroll anchoring is off while `data-drag-active` is set. Edge scrolling runs by the clock (24px for each sixtieth of a second) and an edge the item was lifted beside waits until the pointer leaves its band or goes 10px on towards it.
