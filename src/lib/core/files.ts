import { parse, type Song, writtenBars } from './parse.js';

// FILES

// In a file holding several songs, a line of dashes ends one song and starts the next.
const SEPARATOR = /^\s*-{3,}\s*$/m;

/** Splits the text of a file into its songs. */
export function splitSongs(text: string): string[] {
	return text
		.split(SEPARATOR)
		.map((song) => song.trim())
		.filter((song) => song !== '')
		.map((song) => song + '\n');
}

/**
 * Whether a text reads as a barsheet rather than as something else that happens to be on the
 * clipboard: it has bars with chords in them, and little that the parser cannot place.
 */
export function isBarsheet(text: string): boolean {
	const song = parse(text);
	const bars = writtenBars(song);
	const chords = bars.filter((bar) => bar.items.some((item) => item.chord)).length;
	const lines = text.split('\n').filter((line) => line.trim() !== '').length;
	return (
		bars.length >= 2 && chords * 2 >= bars.length && song.problems.length <= Math.max(1, lines / 4)
	);
}

/** The barsheets in a text, which may hold several songs; empty when it is something else. */
export function barsheetsIn(text: string): string[] {
	return splitSongs(text.replace(/\r\n/g, '\n')).filter(isBarsheet);
}

/** Joins songs into the text of one backup file. */
export function joinSongs(texts: string[]): string {
	return texts.map((text) => text.trim() + '\n').join('\n---\n\n');
}

/** A file name for a song, made from its title. */
export function fileName(song: Song): string {
	const slug = (song.title ?? '')
		.normalize('NFKD')
		.replace(/[^\w\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-')
		.toLowerCase();
	return (slug || 'barsheet') + '.txt';
}
