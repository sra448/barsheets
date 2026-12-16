# Screens

There are four screens. Each has a sketch in [`sketches/`](sketches/): a PNG to look at, and a static HTML file with the exact markup, sizes and colours to build from. The main target is a tablet in landscape (about 1180 × 820) on the keyboard's music stand, plus a desktop browser for entering songs.

## 1. Chart view

![Chart view sketch](sketches/1-chart-view.png)

Markup: [sketches/1-chart-view.html](sketches/1-chart-view.html)

The whole song on one screen. This is the default view of a song.

- **Header:** a button back to the song list; the title, large; transpose down / current key / transpose up; a toggle between letter chords and numbers; Edit; Play (opens stage mode).
- **Flow strip:** one pill per step of the flow, weighted by section (chorus solid, verse grey, the rest outlined). At its far end: key, tempo, time signature and bar count.
- **Sections:** each section once, in two columns. A section has an id badge of the same weight, its name, the lyric cue, and a repeat marker (`×2`) when its rows repeat.
- **Bars:** four per line. A bar shows its chord in large type; a split bar shows its chords spread across the cell; the note sits below in small type. `%` is shown as written.

The aim is no scrolling and big text. The bars grow until the song takes about nine tenths of the room, so the chart is big without being crammed. If a song does not fit, the bars shrink first; scrolling is the fallback, and a chart that scrolls goes back to a readable size. A bar whose chords are too wide for it gets smaller chords on its own, so one crowded bar does not shrink the whole chart.

At the bottom, less prominent than the chart, a line shows the scale of the key: each note with its step number (`1 A  2 B  3 C …`). It follows the transposition, and it tells what the numbers stand for when the chart shows numbers. A minor key shows its natural minor scale.

**Printing:** printing the chart view (the browser's own Print) gives the song on one A4 sheet, landscape: title, flow strip, chart and scale line, without the buttons. The chart is fitted to the sheet the way it is fitted to the screen, always in two columns and in the light colours, whatever the screen it is printed from. It prints what the view shows, so a transposed key or the numbers are printed as such.

**Chord card:** tapping a chord opens a card with its name in words beside the symbol (`Esus`, "E suspended fourth"), since the chart writes chords short, and with its notes, from the root up, each with its step in the chord (`E A B` / `1 4 5` for Esus4), and a keyboard with those keys marked. The bass of a slash chord is shown below the chord in another colour. The card shows the chord in the key the chart is shown in. It closes with its button, a tap beside it, or Escape. A quality the app does not understand gets a card that says so.

**Playing less:** each note on the card says what it does for the chord: core (the third and the seventh), colour (a note the symbol names, like a 13 or a changed fifth), root, or optional (the plain fifth, and a 9 that a 13 only implies). Below the keyboard, "With a bass player" names the notes that are enough once someone else plays the root; the others are faded on the card and shown as rings on the keyboard. When the chord without its root is a chord of its own, the card says so (Dm7 without D is the shape of F). A plain triad keeps its fifth, and a slash chord keeps its root, because the bass plays another note.

**Functions**: the chart view always draws a bold coloured line at the foot of each chord, overlapping the letters like a highlighter, for what it does in the key: home (tonic), away (subdominant) or tension (dominant). A chord from outside the key that still does one of the three jobs gets a thinner, paler line in that job's colour; one that does not gets no line. A `%` bar gets the line of the bar it repeats. The scale line carries the legend, and each step number in it has the line of the chord the key builds on that step. The editor's preview and stage mode do not mark functions.

## 2. Stage mode

![Stage mode sketch](sketches/2-stage-mode.png)

Markup: [sketches/2-stage-mode.html](sketches/2-stage-mode.html)

For playing. Dark, large, and readable from a metre away.

- **Top:** title; current section and bar ("Chorus 1 · bar 3 of 8"); tempo with slower / faster buttons; Exit.
- **Flow strip:** full width. Played steps are dimmed, the current step is highlighted.
- **Current section:** its bars at large size, four per line. The current bar is highlighted and shows beat dots; bars already played are dimmed.
- **Next:** the following section as one compact row of bars.
- **Controls:** Previous section, Tap on beat 1 to resync, Next section.

### The playhead

- With `tempo` and `time`, each bar has a known length. A timer advances the highlight bar by bar and follows the flow from section to section.
- A band does not play to a click, so the playhead drifts. Resyncing must be one action: tapping the resync button (or pressing space) sets the playhead to beat 1 of the nearest bar.
- Left and right arrow keys jump to the previous and next section. A Bluetooth page-turner pedal sends exactly these keys, so it works without extra code.
- Tapping a step in the flow strip jumps there.
- The screen must stay awake while stage mode is open (Screen Wake Lock API).

## 3. Edit as text

![Edit as text sketch](sketches/3-edit-as-text.png)

Markup: [sketches/3-edit-as-text.html](sketches/3-edit-as-text.html)

The main way to enter a song, made for a PC keyboard.

- **Left:** a text editor with the song in the [text format](format.md), with line numbers and light syntax colouring (header names, section lines, notes).
- **Right:** a live preview that renders the chart as you type. The bar under the text cursor is outlined.
- **Problems:** a strip under the editor shows the first problem the parser found, with its line number. The line is underlined in the text.
- **Legend:** one line reminding of the syntax.
- **Header buttons:** Paste chart (replace the text from the clipboard), Export .txt, Done.

Saving is automatic.

## 4. Edit by tapping (later)

![Edit by tapping sketch](sketches/4-edit-by-tapping.png)

Markup: [sketches/4-edit-by-tapping.html](sketches/4-edit-by-tapping.html)

For fixing a chart on the tablet at rehearsal. Not part of the first version.

- Tap a bar to select it. A keypad at the bottom sets root, chord type, and bass note.
- Buttons: Split bar, Same as before (`%`), Add note, Delete bar, Next bar.
- The flow strip becomes editable: drag to reorder, tap to remove or repeat, `+` to add.
- Sections can be renamed, duplicated, deleted, and added.

Every change made here is written back to the text, so the text stays the single source of truth.

## Song list

Not sketched yet. It needs: a list of songs with title and key, search, New barsheet, and import / export of all songs as files for backup.

**Export all:** opens a card with every song as one text, songs separated by a line of dashes. Copy puts it on the clipboard; Save as file downloads it as `barsheets-<date>.txt`. Import on another device takes either.

**Import:** opens a card that mirrors the export card: a text field to paste one song or many into, a Paste button that fills it from the clipboard, and Open file for one or more text files. The card says how many songs it found and how many of them are stored already, and its main button adds the new ones. One new song opens straight away; several are added to the list. Text that does not read as a barsheet (bars with chords, few lines the parser cannot place) cannot be added. Spaces at the start and end of lines, which copying tends to add, are taken off.

**Clipboard offer:** where the browser lets the app read the clipboard without a tap (Chrome and Edge, once the player has allowed it), the list looks at the clipboard when it opens or gets the focus, and offers a new barsheet it finds there in a banner: Add it, or Not now. Other browsers only allow reading on a tap, so there the import card is the way.
