import type { Song } from './parse.js';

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
