# Barsheets

Chord charts for the stage: a whole song on one screen, bar by bar, made for a tablet on the keyboard's music stand.

**Try it: [sra448.github.io/barsheets](https://sra448.github.io/barsheets/)**. It runs in the browser, keeps your songs on your device and works offline once opened.

A song is a plain-text file in the [barsheet format](docs/format.md). Every view is rendered from that text.

## What it does

- **Chart view** — the whole song on one screen: each section once, four bars per line, and a flow strip that says in which order the sections are played. If the song does not fit, the bars shrink before anything scrolls.
- **Transposing and numbers** — move the chart to another key, or show the chords as steps of the key (1, 4, 5).
- **Stage mode** — dark and large. A playhead follows tempo and flow from bar to bar; tap (or press space) on beat 1 to resync it with the band. The arrow keys jump between sections, so a Bluetooth page-turner pedal works too. The screen stays awake.
- **Edit as text** — a text editor with syntax colouring, a live preview that outlines the bar under the cursor, and the parser's problems shown under the text.
- **Song list** — search, new barsheet, import and export as `.txt` files.
- **Offline** — after the first visit the app works without a connection and can be added to the home screen.

Songs are stored in the browser (IndexedDB). They stay on the device they were entered on and are not synced anywhere; use export and import to move them. No songs are part of this repository.

## How it is built

SvelteKit and Svelte 5, built as a fully static site, with pnpm.

- `src/lib/theory/` — the music-theory library (pitch → interval → scale → chord → progression), copied unchanged from [simple-chord-sheet](https://github.com/sra448/simple-chord-sheet).
- `src/lib/core/` — the barsheet core, plain TypeScript without any framework: `parse` (text → song plus problems), `chord` (chord symbols), `key` (keys, transposing, numbers), `timeline` (flow and repeats written out, and the playhead), `highlight` (syntax colouring), `sections` (section colours), `files` (import and export).
- `src/lib/songs.svelte.ts` — the IndexedDB-backed song store.
- `src/lib/ui/` — the chart, bar, section and editor components.
- `src/routes/` — the song list (`/`), the chart (`/song/[id]`), the editor (`/song/[id]/edit`) and stage mode (`/song/[id]/play`).
- `src/service-worker/` — caches the built app so it runs offline.
- `src/app.css` — the [design tokens](docs/design.md).

The specification lives in [`docs/`](docs/): the [plan](docs/plan.md), the [text format](docs/format.md), the [screens](docs/screens.md) with their sketches, and the [design tokens](docs/design.md).

## Developing

```sh
pnpm install
pnpm dev        # start the dev server
pnpm test       # unit tests for the theory library and the core
pnpm check      # type-check
pnpm lint       # prettier + eslint
pnpm build      # static build into ./build
```

The build is a static site with `404.html` as the app shell for song URLs, the way GitHub Pages serves it. Set `BASE_PATH` (for example `/barsheets`) when the site is not served from the root.

## Deploying

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages at [sra448.github.io/barsheets](https://sra448.github.io/barsheets/) (`.github/workflows/deploy.yml`). For this, Pages must be turned on in the repository settings with "GitHub Actions" as the source.
