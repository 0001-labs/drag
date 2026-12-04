# Drag

> **Read first:** `/Users/joachim/.agents/harness-instructions.md` (harness instructions), `/Users/joachim/0001/AGENTS.md` (0001). This file wins where they differ.

Ezo list: [`18PZXO`](https://ezo.gs/18PZXO) (Drag), where this project's documentation lives.

Drag is the framework-neutral TypeScript drag library, with documentation at https://drag.0001.dev and Play, an Ezo board on Drag and on @hello-pangea/dnd to compare them, on the documentation's front page (`play/`, mounted by `docs/src/components/Play.tsx`; `/playground/` redirects there). Call it Play, never playground. Product code: `DRAG`, as recorded in System. Its independent public repository is `0001-labs/Drag`; work on main and keep commits scoped to Drag.

## System parts

System node: `drag` ([map](https://system.0001.dev/system?focus=drag)). Selected requirements: `documentation`, `sharing`, `ds1`, `platform-web`, `stack-cloudflare`. Read their guides and dependencies through the studio selection workflow.

- The docs are built by Design system 1's docs kit (Sync 1 `documentation` export in `docs/src/vendor/docs-kit`; `vp run docs:build`, `vp run docs:dev`) and follow Aa's documentation layout. The shared overview remains at docs.0001.dev and links here.
- Design system 1 comes from npm: `@0001-labs/design-system-1` is pinned at an exact version in `devDependencies` (move it with `pnpm add -D --save-exact @0001-labs/design-system-1@<version>`). The docs import its scaling, grid and i18n by package specifier, and the docs kit resolves `@ds1/` to the package's `dist` (`ds1` in `docs/docs.config.ts`). The stylesheets the pages link by URL (`/one.css`, `/prose.css`, `/controls.css`, with their faces and `/icons/handle.svg`) are copied from the package into `play/ds1` by `scripts/ds1-public.mjs`, which `docs:build` and `docs:dev` run; that folder is git-ignored and is the docs' public folder. The licensed GT faces come from the hosted `https://designsystem1.com/ds1/licensed/v1/fonts.css`, linked in the docs head. Only `documentation` stays on Sync 1. The library itself is headless and imports no Design system 1.
- The library is headless; the docs style its examples. The documentation uses DS1 Page and Sidebar from the package, with product-owned components in `docs/src/components`. Navigation and contents dividers resize independently and remember their widths; DS1 Page owns the mobile drawer. Follow DS1's minimal docs chrome: a two-square brand header, GitHub alone in the footer, no Terms/Privacy links, version badge, duplicate header links or header search.
- This is a public static library site: no sign-in, accounts, backend, payments or personal data. Support and licensing point to the public repository. Per the explicit documentation design decision, omit site legal links from this static library docs footer. Feature flags do not apply to complete static documentation.
- Docs describe the source of the latest release. A docs deployment is not a package release or a public-source push.

## Checks and release

Run `vp run check`, `vp run test`, `vp run build` and `vp run site:build` for sync integrity, types, lint, library tests, package exports and the documentation site. Vite+ Pack builds the library with Rolldown. The docs kit resolves Vite to the Vite+ core through the pnpm catalog. Browser testing follows the harness rule; it is not automatically required for documentation edits.

`vp run deploy` checks the source with `sync1 guard`, builds the docs with Play on their front page, and publishes the `drag` Cloudflare Worker. Verify the dedicated domain over HTTP and compare its `drag-revision` meta value with the deployed commit, then check key pages and asset URLs. The fallback workers.dev address alone does not prove drag.0001.dev works. This host intentionally uses the zone route `drag.0001.dev/*`: its existing externally managed DNS record blocks custom-domain attachment, while the zone route serves the checked Worker successfully. Keep that route unless the DNS ownership is migrated.

Run `vp run release patch --dry-run` from a clean `main` to check, test, build and pack the proposed version locally. Drop `--dry-run` to commit the version locally and push a tag containing the npm archive and its publish workflow. GitHub Actions publishes that archive through npm trusted publishing. Watch the workflow and confirm the version with `npm view`. Use `current` to retry a failed push of a prepared release. Rerun a failed workflow from GitHub Actions. Drag releases go to `latest`.

## One settle per drop

A reorder must land directly in its final grid-aligned layout once. Resolve destination membership, wrapping, sizing and spacing before measuring the landing target; do not land in a provisional position and then reposition after committing. Adapters that change layout on drop use `prepareDrop` to commit and return the final authored element before the existing overlay settles. One owner animates the handoff; cancellation and reduced motion must leave correct final geometry without a second correction. Pointer regression tests must compare the landing endpoint with the committed element, including side placement and mixed-height content.

The landing and every sibling are measured where the commit drew them before anything is set sliding: an item dropped while its list is still on its way lands where it rests, a list that slides carries its items with it (an item slides only as far as it stands off from its list), and a sibling's resting place counts the slide of anything it stands in. A prepared drop is checked once more a frame after the drag ends, so a page that moves a sibling during the landing or in its own redraw is reported as a `drop` move too.

Siblings move once per change of place. At lift the engine measures each list's flow (`src/flow.ts`: starts, sizes, margins, gap, collapsing block margins) and checks it draws the list where the page did; where it holds, siblings shift straight to where the dropped order will draw them. Where it does not (wrapping rows, multi-column grids, spacing that depends on position), the uniform room remains. `onMovement` reports every sibling move: `drag` while carried, `drop` for any move after release, which is a second movement and a bug in the prediction or the page.

## A drag always ends

Nothing stays lifted, whatever the page or the pointer does: `prepareDrop` throwing or rejecting ends the drag as a cancel and raises the error through `reportError`; a mouse moving with no button down (released out of sight) drops the press and sends a carried item home; a pointer pressed during a keyboard carry puts the item back; a press during the landing lands the drop at once and is handled as a new press; a cancel with the button still down swallows the click of the release. Each has a test under "when the page or the pointer lets it down" in `tests/sortable.test.ts`: add the case there when a new way of getting stuck is found.

## The preview is the item as drawn

`cloneForPreview` writes each element's resolved standard properties onto its copy; custom properties are written on the item, and inside it only where something still reads them (a custom element, an element with `::before` or `::after`) and only where they differ from the item's. Subtrees with `display: none` are skipped. A component the page has no definition for (made in another window and adopted, as in Consistency's canvas) is copied with its shadow tree as it stands; one the page defines draws itself. Scroll offsets and canvas pictures are carried over. `onPreview` gives the page the last word (Consistency takes its selection marks off). Scroll anchoring is off while `data-drag-active` is set. Edge scrolling runs by the clock (24px for each sixtieth of a second) and an edge the item was lifted beside waits until the pointer leaves its band or goes 10px on towards it.
