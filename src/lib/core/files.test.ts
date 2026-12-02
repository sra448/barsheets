import { describe, expect, it } from 'vitest';
import { EXAMPLE_SONG, NEW_SONG } from './example.js';
import { fileName, joinSongs, splitSongs } from './files.js';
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
