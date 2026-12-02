# Barsheets

A personal web app for chord charts, built for a keyboard player in a band.

A *barsheet* is a song written as a grid of bars instead of lyrics with chords on top. Each section (verse, chorus, bridge) is written once, and a flow line says in which order the sections are played. Most songs then fit on one tablet screen.

## Why

- Chord sites show lyrics with chords above them, repeated for every verse. That takes a lot of space and is made for guitar.
- A band keyboardist mostly needs: which chord, in which bar, with which voicing, and where the stops are.
- Song data stays private (local storage or a private database). No songs are stored in this repository.

## Docs

- [docs/format.md](docs/format.md): the plain-text song format
- [docs/screens.md](docs/screens.md): the screens and how they behave
- [docs/design.md](docs/design.md): colours, type, and layout tokens
- [docs/plan.md](docs/plan.md): tech stack and build order

## Sketches

| Chart view | Stage mode |
|---|---|
| ![Chart view](docs/sketches/1-chart-view.png) | ![Stage mode](docs/sketches/2-stage-mode.png) |

| Edit as text | Edit by tapping |
|---|---|
| ![Edit as text](docs/sketches/3-edit-as-text.png) | ![Edit by tapping](docs/sketches/4-edit-by-tapping.png) |

The same sketches as static HTML are in [docs/sketches/](docs/sketches/). The song in them is invented. The editable originals are on a design canvas: https://claude.ai/artifact/JgxtQfXriS3JzSVfi4Hs7R (private to the author).

## Status

Planning. No code yet.
