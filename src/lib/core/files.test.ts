import { describe, expect, it } from 'vitest';
import { EXAMPLE_SONG, NEW_SONG } from './example.js';
import { barsheetsIn, fileName, joinSongs, splitSongs, tidy } from './files.js';
import { parse } from './parse.js';

describe('song files', () => {
	it('round-trips several songs through one file', () => {
		const file = joinSongs([EXAMPLE_SONG, NEW_SONG]);
		expect(splitSongs(file)).toEqual([EXAMPLE_SONG, NEW_SONG]);
	});

	it('reads a file with a single song', () => {
		expect(splitSongs('\n' + NEW_SONG + '\n\n')).toEqual([NEW_SONG]);
		expect(splitSongs('  \n')).toEqual([]);
	});

	it('names a file after the song', () => {
		expect(fileName(parse(EXAMPLE_SONG))).toBe('example-song.txt');
		expect(fileName(parse('title: Où est-ce? (live)'))).toBe('ou-est-ce-live.txt');
		expect(fileName(parse(''))).toBe('barsheet.txt');
	});
});

describe('barsheetsIn', () => {
	it('finds a barsheet', () => {
		expect(barsheetsIn(EXAMPLE_SONG)).toHaveLength(1);
		expect(barsheetsIn('title: Two bars\n\n[A] Verse\n| C | G |\n')).toHaveLength(1);
	});

	it('finds each song of a backup', () => {
		expect(barsheetsIn(joinSongs([EXAMPLE_SONG, EXAMPLE_SONG]))).toHaveLength(2);
	});

	it('reads Windows line ends', () => {
		expect(barsheetsIn(EXAMPLE_SONG.replace(/\n/g, '\r\n'))).toHaveLength(1);
	});

	it('leaves other text alone', () => {
		expect(barsheetsIn('')).toEqual([]);
		expect(barsheetsIn('https://example.com/some/page')).toEqual([]);
		expect(barsheetsIn('Dear all,\n\nrehearsal is on Thursday | bring cables.\n\nFlo')).toEqual([]);
		expect(barsheetsIn('const a = b | c;\nconst d = e | f;\n')).toEqual([]);
		expect(barsheetsIn('| Name | Age |\n| --- | --- |\n| Ann | 31 |\n')).toEqual([]);
	});
});

describe('tidy', () => {
	it('takes the spaces off the start and end of every line', () => {
		expect(tidy('  title: A\n\t[V] Verse  \n   | C | G |\n')).toBe(
			'title: A\n[V] Verse\n| C | G |\n'
		);
	});

	it('keeps the spaces inside a line and the empty lines', () => {
		expect(tidy('key: Am  tempo: 92\n\n| Am "pads only" | F |\n')).toBe(
			'key: Am  tempo: 92\n\n| Am "pads only" | F |\n'
		);
	});

	it('tidies each song of an indented backup', () => {
		const indented = joinSongs([EXAMPLE_SONG, NEW_SONG]).replace(/^/gm, '    ');
		expect(splitSongs(indented)).toEqual(
			[EXAMPLE_SONG, NEW_SONG].map((song) => song.trim() + '\n')
		);
	});
});
