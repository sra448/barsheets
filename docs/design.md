# Design tokens

Colour carries meaning in a chart: section colours, chord functions, the current bar. So the app itself is nearly grey. Its surfaces, borders and text keep only a trace of the sea-green hue, and the palette colours ("Tropical Sunrise") appear only where they say something.

## Palette

| Name            | Hex       | Used for                                                           |
| --------------- | --------- | ------------------------------------------------------------------ |
| Amber Glow      | `#ff9f1c` | Section colour; current bar, position and tap button in stage mode |
| Honey Bronze    | `#ffbf69` | Section colour; notes in the text editor                           |
| White           | `#ffffff` | Bar cards                                                          |
| Frozen Water    | `#cbf3f0` | Not used at the moment                                             |
| Light Sea Green | `#2ec4b6` | Section colour; header names in the text editor                    |

## Neutral colours

These are the sea-green hue with almost all colour taken out, at different lightness levels. In code they are derived from the palette with `oklch()` relative colours; the hex values below are what that gives.

### Light views (chart, editing)

| Token        | Hex       | Used for                                                       |
| ------------ | --------- | -------------------------------------------------------------- |
| `page`       | `#F6F9F9` | Page background                                                |
| `card`       | `#ffffff` | Bars, buttons                                                  |
| `strip`      | `#E6EDEC` | Flow strip, selected-bar fill, pressed toggles                 |
| `border`     | `#CCD7D5` | Bar and button borders                                         |
| `text`       | `#1E2625` | Main text, chords                                              |
| `text-muted` | `#55605F` | Notes, lyric cues, labels                                      |
| `select`     | `#354D4A` | Outline and text of the selected bar, `×2` markers, text links |
| `action`     | `#1E2625` | Primary buttons (Play, Done), with a white label               |

### Dark views (stage mode, text editor pane, dark mode)

Dark mode is optional and off by default; a toggle on the song list turns it on for this browser. It shows the light views in the colours below. Two things differ from stage mode: primary buttons are light instead of amber, because amber stays reserved for the playhead, and the function strokes are dark versions of their colours, because the letters standing in them are light.

| Token            | Hex       | Used for                                           |
| ---------------- | --------- | -------------------------------------------------- |
| `page`           | `#121717` | Background                                         |
| `surface`        | `#1F2625` | Upcoming bars, buttons, current line in the editor |
| `surface-dim`    | `#19201F` | Bars already played                                |
| `surface-raised` | `#313A39` | Upcoming steps in the flow strip                   |
| `border`         | `#44504E` | Borders                                            |
| `text`           | `#F8FBFA` | Main text                                          |
| `text-muted`     | `#B4C1BF` | Secondary text, played bars                        |
| `current`        | `#ff9f1c` | Current bar outline, current flow step, beat dots  |
| `current-fill`   | `#3A2A0C` | Fill of the current bar                            |

The red of the editor's error strip (`#FCA5A5` on `surface`) is the only colour from outside the palette.

## Function colours

The optional function lines under chords use three hues the palette does not have, so they cannot be mistaken for section colours: blue for tonic, violet for subdominant, red for dominant. They are defined once in `app.css` (`--function`). Like the error red, they are from outside the palette.

## Section colours

Badges and flow pills take the colour of their section, so the shape of a song is readable from the colours alone. The colours are soft tints of the palette with dark letters (`text`), so they fit the near-grey app and do not compete with the chords.

| Section      | Background               |
| ------------ | ------------------------ |
| Intro, Outro | Neutral grey             |
| Verse        | Light sea green          |
| Pre-chorus   | Pale honey               |
| Chorus       | Soft amber               |
| Bridge       | Sea green, a step darker |

Verse and bridge share a hue and differ in lightness only. Sections with other ids cycle through the list.

## Contrast rules

- Body and label text has a contrast of at least 4.5:1 against its background; large chord symbols at least 3:1.
- The palette colours are mid-lightness, so they work as fills with dark text on them, but not as small text on a light page. Use `select` or `text` for small text.
- Never signal something by colour alone: the current bar also has a thicker outline and beat dots, and a selected bar also has a thicker outline.

## Type

| Use                   | Font                   | Notes                                                           |
| --------------------- | ---------------------- | --------------------------------------------------------------- |
| Chords, title, badges | Space Grotesk, 600–700 | 24 px in the chart, 52 px for the current section in stage mode |
| Interface text        | Inter, 400–600         | 13–15 px; notes under chords 11 px                              |
| Text editor           | JetBrains Mono, 400    | 13.5 px, 24 px line height                                      |

## Layout

- Bars: four per line, 6 px gap, 8 px corner radius, 68 px high in the chart, 132 px in stage mode.
- Touch targets are at least 44 × 44 px.
- Page padding 28 px vertical, 36 px horizontal on a tablet.
