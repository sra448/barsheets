import type { ChordSymbol } from '#lib/core/chord.js';
import { chordRole } from '#lib/core/function.js';
import type { Bar, BarItem, Song } from '#lib/core/parse.js';
import { chordLabel, type ChordLabel, type Key, transposeChord } from '#lib/core/key.js';

/** How a chart is being looked at: in which key, and as letters or numbers. */
export type View = {
	/** The key the chart is written in. */
	written: Key | undefined;
	/** The key it is shown in. */
	shown: Key | undefined;
	numbers: boolean;
	/** Whether chords are marked by their function in the key. */
	functions?: boolean;
};

/** What to show for something written in a bar; text that is no chord is shown as written. */
export function itemLabel(item: BarItem, view: View): ChordLabel {
	if (!item.chord) return { root: item.text, quality: '' };
	return chordLabel(item.chord, view.written, view.shown, view.numbers);
}

/** The chord a view sounds for something written in a bar: the written chord, transposed. */
export function itemChord(item: BarItem, view: View): ChordSymbol | undefined {
	if (!item.chord || !view.written || !view.shown) return item.chord;
	return transposeChord(item.chord, view.written, view.shown);
}

/**
 * The classes that mark a chord with its function ('dominant', or 'dominant outside' for a chord
 * from outside the key), if the view marks functions and the chord has one.
 */
export function itemFunction(item: BarItem, view: View): string | undefined {
	if (!view.functions || !item.chord || !view.written) return undefined;
	const role = chordRole(item.chord, view.written);
	return role && role.function + (role.outside ? ' outside' : '');
}

/** The function of a whole bar, when all its chords share one: what a '%' after it repeats. */
export function barFunction(bar: Bar | undefined, view: View): string | undefined {
	const functions = new Set(bar?.items.map((item) => itemFunction(item, view)));
	return functions.size === 1 ? [...functions][0] : undefined;
}

/** What each '%' bar repeats: the last bar before it, in its section, that names its chords. */
export function repeatedBars(song: Song): Map<Bar, Bar> {
	const repeated = new Map<Bar, Bar>();
	for (const section of song.sections) {
		let last: Bar | undefined;
		for (const bar of section.rows.flatMap((row) => row.bars)) {
			if (!bar.same) last = bar;
			else if (last) repeated.set(bar, last);
		}
	}
	return repeated;
}

/** Notes are typed in ASCII; show their accidentals as proper glyphs ('top: G#' → 'top: G♯'). */
export function formatNote(note: string): string {
	return note.replace(/\b([A-G])#/g, '$1♯').replace(/\b([A-G])b(?![a-z])/g, '$1♭');
}
