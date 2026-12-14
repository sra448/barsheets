# The barsheet text format

A song is one plain-text file. The format is meant to be fast to type on a PC, easy to diff, and simple enough that a chart produced elsewhere (including by an AI) can be pasted in.

This is version 0 of the format. Points that are not decided yet are listed under [Open questions](#open-questions).

## Example

The song below is invented.

```
title: Example Song
key: Am  tempo: 92  time: 4/4
flow: I V V P C V P C B C C O

[I] Intro
| Am "RH riff" | % | F | E7 "top: G#" |

[V] Verse > Late train, empty…
| Am "pads only" | F | C | G/B |
| Am | F | Dm7 | E7 "build" |

[P] Pre-chorus > And I know…
| F G/F | Em7 | Dm7 | Esus4 E7 |

[C] Chorus > Carry me over…
| C "top: E" | G/B | Am | Am/G |
| F | C/E | Dm7 | G "stop on 4" |

[B] Bridge > instrumental
| Fmaj7 | % | Em7 | % |
| Dm7 | % | Esus4 | E7 | x2

[O] Outro
| Am "RH riff" | F | Am | Am "hold" |
```

## Structure

A file has two parts: a header, then one or more sections. Blank lines are ignored everywhere.

### Header

Header lines are `name: value` pairs. Several pairs may share a line, separated by two or more spaces.

| Name    | Required | Meaning                                                                                                               | Example               |
| ------- | -------- | --------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `title` | yes      | Song title                                                                                                            | `title: Example Song` |
| `key`   | yes      | Key the chart is written in. A trailing `m` means minor.                                                              | `key: Am`, `key: Bb`  |
| `tempo` | no       | Beats per minute. Needed for the playhead in stage mode.                                                              | `tempo: 92`           |
| `time`  | no       | Time signature. Defaults to `4/4`.                                                                                    | `time: 3/4`           |
| `flow`  | no       | Order in which sections are played, as section ids separated by spaces. Defaults to each section once, in file order. | `flow: I V V C`       |

Unknown header names are kept and ignored, so the format can grow. One of them is already shown: `artist` appears beside the title in the song list.

### Sections

A section starts with a line of the form:

```
[ID] Name > lyric cue
```

- `ID` is a short id, usually one letter, unique within the song. It is what `flow` refers to.
- `Name` is the display name.
- `> lyric cue` is optional: the first few words of the section, to help find the place. Full lyrics do not belong in a barsheet.

The lines after it, up to the next section line, are bar rows.

### Bar rows

A bar row starts and ends with `|`, and `|` separates the bars.

```
| Am | F | C | G/B |
```

- A row usually holds four bars, but any number is allowed. The chart view wraps at four per line.
- `x2` (or `x3`, …) after the closing `|` repeats that row.

### Inside a bar

| Content                                 | Meaning                                                                       | Example                                     |
| --------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------- |
| One chord                               | The chord lasts the whole bar.                                                | `Am`                                        |
| Two or more chords, separated by spaces | The bar is split evenly between them.                                         | `F G/F`                                     |
| `%`                                     | Same as the previous bar.                                                     | `%`                                         |
| A quoted string                         | A free-text note for the bar: voicing hints, stops, dynamics, who plays what. | `"top: E"`, `"stop on 4"`                   |
| Nothing                                 | A bar of rest.                                                                | two bar lines with only spaces between them |

### Chords

A chord is: root, optional accidental, optional quality, optional bass note.

```
root        A–G
accidental  # or b            (♯ and ♭ are also accepted)
quality     anything up to the slash: m, 7, maj7, m7, sus4, dim, add9, m7b5, …
bass        / followed by a note: /E, /Bb
```

Examples: `C`, `F#m7`, `Bbmaj7`, `G/B`, `Am/G`, `Esus4`.

The parser only needs to understand root and bass, because those are what transposing changes. The quality is kept as written in the text. On screen it is shown in a compact form, however it was typed: `Δ7` for `maj7`, `+` for `aug`, `°` for `dim`, `ø` for `m7b5`, `sus` for `sus4`. Minor stays `m`.

## Parsing rules

- The parser never throws on bad input. It returns the song it could read plus a list of problems, each with a line number and a message. The editor shows these under the text.
- Problems worth reporting: an unknown chord, a `flow` id with no matching section, a duplicate section id, a row whose bar count differs from the other rows of the section, and a missing `title` or `key`.
- The parser keeps enough position information to map a cursor position in the text to a bar, so the live preview can outline the bar being edited.

- The parser is forgiving about text that is still being typed: a row may lack its closing `|`, and a note may lack its closing quote.

## Several songs in one file

A line of three or more dashes (`---`) ends one song and starts the next. The app writes such a file for "Export all" and reads it on import; a file with a single song needs no dashes.

## Open questions

1. **Notes per chord.** A quoted note attaches to the whole bar. In a split bar there is no way yet to attach a hint to one of the chords.
2. **Uneven splits.** Two chords in a bar are assumed to be half and half. Three beats plus one would need beat marks, for example dots: `F . . G`.
3. **Inversions.** For now the right-hand voicing is a free-text note (`"top: E"`). If the author settles on a fixed notation for inversions, it should become part of the chord syntax so it can be transposed.
4. **Time signature changes.** `time` is per song. A per-section or per-bar override is needed for songs that change metre.
5. **Endings.** First and second endings are written out as separate rows for now.
