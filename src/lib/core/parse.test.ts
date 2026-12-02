import { describe, expect, it } from 'vitest';
import { EXAMPLE_SONG } from './example.js';
import { barAt, lineAndColumn, parse, problemsByLine, writtenBars } from './parse.js';

const messages = (text: string) => parse(text).problems.map((problem) => problem.message);
const HEAD = 'title: T\nkey: C\n';

describe('the example from the format doc', () => {
	const song = parse(EXAMPLE_SONG);

	it('has no problems', () => {
		expect(song.problems).toEqual([]);
	});

	it('reads the header', () => {
		expect(song.title).toBe('Example Song');
		expect(song.key).toEqual({ tonic: 'A', minor: true });
		expect(song.tempo).toBe(92);
		expect(song.time).toEqual({ beats: 4, unit: 4 });
		expect(song.flow.join(' ')).toBe('I V V P C V P C B C C O');
	});

	it('reads the sections', () => {
		expect(song.sections.map((section) => section.id).join('')).toBe('IVPCBO');
		expect(song.sections[1]).toMatchObject({ name: 'Verse', cue: 'Late train, empty…', line: 8 });
		expect(song.sections[0].cue).toBeUndefined();
		expect(song.sections[2].name).toBe('Pre-chorus');
		expect(song.sections.map((section) => section.rows.length)).toEqual([1, 2, 1, 2, 2, 1]);
	});

	it('reads bars: chords, notes, repeats and splits', () => {
		const [am, same, , e7] = song.sections[0].rows[0].bars;
		expect(am.items).toEqual([{ text: 'Am', chord: { root: 'A', quality: 'm' } }]);
		expect(am.note).toBe('RH riff');
		expect(same).toMatchObject({ same: true, items: [] });
		expect(e7.note).toBe('top: G#');

		const split = song.sections[2].rows[0].bars[0];
		expect(split.items.map((item) => item.text)).toEqual(['F', 'G/F']);
		expect(split.items[1].chord).toEqual({ root: 'G', quality: '', bass: 'F' });
	});

	it('reads row repeats', () => {
		expect(song.sections[4].rows.map((row) => row.times)).toEqual([1, 2]);
	});
});

describe('headers', () => {
	it('defaults time to 4/4 and the flow to every section once', () => {
		const song = parse(HEAD + '[A] One\n| C |\n[B] Two\n| F |');
		expect(song.time).toEqual({ beats: 4, unit: 4 });
		expect(song.flow).toEqual(['A', 'B']);
		expect(song.tempo).toBeUndefined();
	});

	it('keeps unknown headers', () => {
		const song = parse(HEAD + 'artist: Someone  capo: 2');
		expect(song.headers).toMatchObject({ artist: 'Someone', capo: '2' });
		expect(song.problems).toEqual([]);
	});

	it('reports a missing title and key', () => {
		expect(messages('[A] One\n| C |')).toEqual([
			'The song needs a title, like “title: Example Song”',
			'The song needs a key, like “key: Am”'
		]);
	});

	it('reports a bad key, tempo and time on their lines', () => {
		expect(parse('title: T\nkey: H\ntempo: fast  time: waltz').problems).toMatchObject([
			{ line: 2, message: '“H” is not a key I know' },
			{ line: 3 },
			{ line: 3 }
		]);
	});

	it('reports flow ids without a section, and plays the rest', () => {
		const song = parse(HEAD + 'flow: A X A\n[A] One\n| C |');
		expect(song.flow).toEqual(['A', 'A']);
		expect(song.problems).toEqual([
			{ line: 3, message: 'The flow names “X”, but there is no section [X]' }
		]);
	});
});

describe('sections and rows', () => {
	it('reports a duplicate section id', () => {
		expect(messages(HEAD + '[A] One\n| C |\n[A] Two\n| F |')).toEqual([
			'There is already a section [A]'
		]);
	});

	it('reports a row whose bar count differs, with the unknown chord marked', () => {
		const song = parse(HEAD + '[C] Chorus\n| C | G/B | Am | Am/G |\n| F | C/E | Dm7 | G | Gx |');
		expect(song.problems).toEqual([
			{ line: 5, message: '“Gx” is not a chord I know', from: 22, to: 24 },
			{ line: 5, message: '5 bars in this row, the others have 4' }
		]);
		expect(problemsByLine(song.problems)).toEqual([
			{ line: 5, message: '“Gx” is not a chord I know, and 5 bars in this row, the others have 4' }
		]);
		// The unknown chord still shows up in the bar, as written.
		expect(song.sections[0].rows[1].bars[4].items).toEqual([{ text: 'Gx' }]);
	});

	it('reads a rest, any number of bars, and a row still being typed', () => {
		const song = parse(HEAD + '[A] One\n| C |  | G |\n| C | F | G\n| C | F | G | x3');
		const [rest, typing, repeated] = song.sections[0].rows;
		expect(rest.bars[1]).toMatchObject({ items: [], same: false });
		expect(typing.bars.map((bar) => bar.items[0].text)).toEqual(['C', 'F', 'G']);
		expect(repeated).toMatchObject({ times: 3 });
		expect(repeated.bars).toHaveLength(3);
		expect(song.problems).toEqual([]);
	});

	it('accepts curly quotes and several notes in a bar', () => {
		const [bar] = writtenBars(parse(HEAD + '[A] One\n| C “top: E” "hold" |'));
		expect(bar.note).toBe('top: E · hold');
	});

	it('never throws on rubbish', () => {
		for (const text of ['', '|', '[', '[]', '| % C |', 'hello', '| "unclosed |', ':\n::', 'x2']) {
			expect(() => parse(text)).not.toThrow();
		}
		expect(parse('| C |').sections[0].rows[0].bars).toHaveLength(1);
	});
});

describe('positions', () => {
	const text = HEAD + '[A] One\n| Am | F G | C |';
	const song = parse(text);

	it('maps a cursor position to a bar', () => {
		const at = (column: number) => barAt(song, 4, column)?.items[0].text;
		expect(at(0)).toBeUndefined();
		expect(at(1)).toBe('Am');
		expect(at(5)).toBe('Am');
		expect(at(6)).toBe('F');
		expect(at(11)).toBe('F');
		expect(at(12)).toBe('C');
		expect(barAt(song, 3, 2)).toBeUndefined();
	});

	it('converts an offset to line and column', () => {
		expect(lineAndColumn(text, 0)).toEqual({ line: 1, column: 0 });
		expect(lineAndColumn(text, text.indexOf('| Am') + 3)).toEqual({ line: 4, column: 3 });
	});
});
