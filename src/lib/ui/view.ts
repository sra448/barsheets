import type { BarItem } from '#lib/core/parse.js';
import { chordLabel, type ChordLabel, type Key } from '#lib/core/key.js';

/** How a chart is being looked at: in which key, and as letters or numbers. */
export type View = {
	/** The key the chart is written in. */
	written: Key | undefined;
	/** The key it is shown in. */
	shown: Key | undefined;
	numbers: boolean;
};

/** What to show for something written in a bar; text that is no chord is shown as written. */
export function itemLabel(item: BarItem, view: View): ChordLabel {
	if (!item.chord) return { root: item.text, quality: '' };
	return chordLabel(item.chord, view.written, view.shown, view.numbers);
}

/** Notes are typed in ASCII; show their accidentals as proper glyphs ('top: G#' → 'top: G♯'). */
export function formatNote(note: string): string {
	return note.replace(/\b([A-G])#/g, '$1♯').replace(/\b([A-G])b(?![a-z])/g, '$1♭');
}
