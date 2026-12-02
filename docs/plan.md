# Plan

## Decisions so far

- **A web app**, used on a tablet at the keyboard and on a PC for entering songs.
- **Text first.** A song is a text file in the [barsheet format](format.md). Every view is rendered from the parsed text, and every editor writes text.
- **Private song data.** Songs are stored in the browser (IndexedDB) and can be exported and imported as files. No songs are committed to this repository. A private database for syncing between devices can come later.
- **Works offline**, because rehearsal rooms have bad reception: installable as a PWA with a service worker.

## Suggested stack

Nothing here is fixed yet.

- pnpm, Vite, TypeScript
- A UI framework of the author's choice. The core (parser, transposing, playhead timing) is plain TypeScript with no framework dependency, so the choice only affects the views.
- Vitest for the core.
- CSS custom properties for the [design tokens](design.md).

## Core modules

These are pure functions and should be written and tested before any UI.

| Module      | Does                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parse`     | Text → song (header, sections, bars, flow) plus a list of problems with line numbers. Also maps a text position to a bar.                                 |
| `chord`     | Splits a chord symbol into root, quality and bass.                                                                                                        |
| `transpose` | Shifts every root and bass note by N semitones and picks sharp or flat spelling from the target key. Also converts chords to numbers relative to the key. |
| `timeline`  | Expands the flow and row repeats into the full list of bars with start times, from tempo and time signature. Stage mode's playhead reads from this.       |
| `serialize` | Song → text, for the tap editor later.                                                                                                                    |

Transposing is small (about 50 lines plus tests). The `tonal` library is an alternative, and the author has an older app whose music-theory code could be reused.

## Build order

1. `parse` and `chord`, with tests built from the example in the format doc.
2. Chart view, rendering a hard-coded song text.
3. Edit as text with live preview and the problem strip.
4. Storage: song list, save, export and import.
5. `transpose` and the number toggle.
6. `timeline` and stage mode, including keyboard and pedal control and the wake lock.
7. PWA: manifest, service worker, offline.
8. Edit by tapping.

After step 4 the app is already usable at rehearsal as a static chart.

## Getting chords into the app

Typing a chart by ear is the slow part. Options to try, none of them fully reliable:

- Audio chord recognition as a first draft, corrected by ear. It handles plain major and minor chords reasonably and does not give inversions.
- Having an AI condense a purchased, detailed score into one chord per bar in the barsheet format.
- Asking an AI for the progression of a well-known song and checking it against the recording.

The "Paste chart" button in the text editor is the entry point for all three.
