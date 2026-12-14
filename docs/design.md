# Design tokens

The look is based on a five-colour palette ("Tropical Sunrise"). The palette is defined once as CSS custom properties, and every other colour is derived from it, so swapping the palette later means changing five values.

## Palette

| Name            | Hex       | Used for                                                                   |
| --------------- | --------- | -------------------------------------------------------------------------- |
| Amber Glow      | `#ff9f1c` | Actions (Play, Done, pressed keys); current bar and position in stage mode |
| Honey Bronze    | `#ffbf69` | Section colour; notes in the text editor                                   |
| White           | `#ffffff` | Bar cards                                                                  |
| Frozen Water    | `#cbf3f0` | Flow strip; fill behind a selected bar                                     |
| Light Sea Green | `#2ec4b6` | Section colour; header names in the text editor                            |

## Derived colours

These are the palette's sea-green hue at other lightness levels. The values below are the ones used in the sketches; in code they should be derived (`oklch()` relative colours or `color-mix()`) instead of hard-coded.

### Light views (chart, editing)

| Token        | Hex       | Used for                                                       |
| ------------ | --------- | -------------------------------------------------------------- |
| `page`       | `#F4FCFB` | Page background                                                |
| `card`       | `#ffffff` | Bars, buttons                                                  |
| `strip`      | `#cbf3f0` | Flow strip, selected-bar fill                                  |
| `border`     | `#B5DDD9` | Bar and button borders                                         |
| `text`       | `#0F2E2B` | Main text, chords                                              |
| `text-muted` | `#47635F` | Notes, lyric cues, labels                                      |
| `select`     | `#0E7C72` | Outline and text of the selected bar, `×2` markers, text links |
| `action`     | `#ff9f1c` | Primary buttons, with `text` as the label colour               |

### Dark views (stage mode, text editor pane)

| Token            | Hex       | Used for                                           |
| ---------------- | --------- | -------------------------------------------------- |
| `page`           | `#0B1F1D` | Background                                         |
| `surface`        | `#12302D` | Upcoming bars, buttons, current line in the editor |
| `surface-dim`    | `#0F2826` | Bars already played                                |
| `surface-raised` | `#1C4541` | Upcoming steps in the flow strip                   |
| `border`         | `#2B5E59` | Borders                                            |
| `text`           | `#F4FCFB` | Main text                                          |
| `text-muted`     | `#9CCFCA` | Secondary text, played bars                        |
| `current`        | `#ff9f1c` | Current bar outline, current flow step, beat dots  |
| `current-fill`   | `#3A2A0C` | Fill of the current bar                            |

The red of the editor's error strip (`#FCA5A5` on `surface`) is the only colour from outside the palette.

## Function colours

The optional function lines under chords use three hues the palette does not have, so they cannot be mistaken for section colours: blue for tonic, violet for subdominant, red for dominant. They are defined once in `app.css` (`--function`). Like the error red, they are from outside the palette.

## Section colours

Badges and flow pills take the colour of their section, so the shape of a song is readable from the colours alone.

| Section      | Background | Label     |
| ------------ | ---------- | --------- |
| Intro, Outro | `#0F2E2B`  | `#ffffff` |
| Verse        | `#2ec4b6`  | `#0F2E2B` |
| Pre-chorus   | `#ffbf69`  | `#0F2E2B` |
| Chorus       | `#ff9f1c`  | `#0F2E2B` |
| Bridge       | `#0E7C72`  | `#ffffff` |

Honey Bronze and Amber Glow are close, so pre-chorus and chorus look similar. This may need a different assignment. Sections with other ids need a fallback, for example cycling through the list.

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
