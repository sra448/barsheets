# Plan

## Decisions so far

- **A web app**, used on a tablet at the keyboard and on a PC for entering songs.
- **Text first.** A song is a text file in the [barsheet format](format.md). Every view is rendered from the parsed text, and every editor writes text.
- **Private song data.** Songs are stored in the browser (IndexedDB) and can be exported and imported as files. No songs are committed to this repository. A private database for syncing between devices can come later.
- **Works offline**, because rehearsal rooms have bad reception: installable as a PWA with a service worker.

## Stack

- pnpm, Vite, TypeScript, SvelteKit with Svelte 5, built as a static site (`adapter-static`).
- The core (parser, transposing, playhead timing) is plain TypeScript with no framework dependency, so Svelte only concerns the views.
- Music theory comes from the author's own library, copied from [simple-chord-sheet](https://github.com/sra448/simple-chord-sheet) into `src/lib/theory/`. A chord is transposed by the interval between the old and the new tonic, which gives each note the spelling of the target key.
- Vitest for the theory library and the core.
- CSS custom properties for the [design tokens](design.md).
- Fonts are bundled (`@fontsource-variable`), because the app has to work offline.

## Core modules

These are pure functions and should be written and tested before any UI.

| Module      | Does                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `parse`     | Text → song (header, sections, bars, flow) plus a list of problems with line numbers. Also maps a text position to a bar.                                    |
| `chord`     | Splits a chord symbol into root, quality and bass.                                                                                                           |
| `key`       | Reads a key, moves it by N semitones with the usual spelling, transposes chords from one key to another, and converts chords to numbers relative to the key. |
| `timeline`  | Expands the flow and row repeats into the full list of bars. The playhead (position from tempo and time signature, resync, jump) lives here too.             |
| `highlight` | Text → coloured runs per line, for the text editor.                                                                                                          |
| `serialize` | Song → text, for the tap editor later. Not written yet.                                                                                                      |

## Build order

1. ✅ `parse` and `chord`, with tests built from the example in the format doc.
2. ✅ Chart view.
3. ✅ Edit as text with live preview and the problem strip.
4. ✅ Storage: song list, save, export and import.
5. ✅ Transposing and the number toggle.
6. ✅ `timeline` and stage mode, including keyboard and pedal control and the wake lock.
7. ✅ PWA: manifest, service worker, offline.
8. Edit by tapping, with `serialize`.

## Decisions made while building

- **Chord notes** (`core/notes.ts`) are read from the quality as written, so they cover more than the 14 qualities the theory library names (6, 9, 13, add9, 7sus4, altered notes). The library's intervals do the spelling.
- **Playing less** is advice on the chord card, not a view of the chart. The chart keeps saying Dm7, because that is what the band plays together; which notes one player leaves out is decided while playing.
- **Functions** are read from each chord alone (`core/function.ts`): the step of its root and whether its quality fits the key. A chord whose role depends on context gets its most common one (Em in C major is tonic). In a minor key, the major chord on 5 and the diminished chord on the raised 7 count as dominants. Chords from outside the key get a role by rules of thumb (`chordRole`): a dominant seventh the key does not have is a secondary dominant, another altered chord on a step of the key does what that step's own chord does, and a few other roots count as borrowed from the parallel key. These are marked more faintly because they are guesses from the chord alone.
- **Numbers** count steps of the key's own scale: major, or natural minor in a minor key. In A minor, Am is 1m, F is 6, G is 7 and E7 is 5⁷. The alternative (numbering a minor key from its relative major, as Nashville charts often do) would make Am a 6m.
- **Bar count** in the chart header is the number of bars played, following the flow and the row repeats.
- **Row repeats** are marked on the last bar of the row (`×2`), not on the section, since they belong to one row.
- **Transposition** is a view setting stored next to the song, not written into its text. The number toggle is a setting of the browser.
- **Stage mode** shows row repeats written out, so the playhead only ever moves forward within a section. The playhead waits on bar 1 until the first tap. Tempo changes made there are not saved.
- **Without a tempo** the playhead cannot run by itself; tapping moves it one bar on.

## Getting chords into the app

Typing a chart by ear is the slow part. Options to try, none of them fully reliable:

- Audio chord recognition as a first draft, corrected by ear. It handles plain major and minor chords reasonably and does not give inversions.
- Having an AI condense a purchased, detailed score into one chord per bar in the barsheet format.
- Asking an AI for the progression of a well-known song and checking it against the recording.

The "Paste chart" button in the text editor is the entry point for all three.
