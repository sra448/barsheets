import { describe, expect, it } from 'vitest';
import { parseChord } from './chord.js';
import {
	chordLabel,
	formatKey,
	type Key,
	keyScale,
	noteNumber,
	parseKey,
	transposeChord,
	transposeKey
} from './key.js';

const key = (text: string): Key => parseKey(text)!;
const label = (chord: string, written: string, shown = written, numbers = false) => {
	const { root, quality, bass } = chordLabel(parseChord(chord)!, key(written), key(shown), numbers);
	return root + quality + (bass ? '/' + bass : '');
};

describe('parseKey', () => {
	it('reads major and minor keys', () => {
		expect(parseKey('Am')).toEqual({ tonic: 'A', minor: true });
		expect(parseKey('Bb')).toEqual({ tonic: 'Bb', minor: false });
		expect(parseKey('F#m')).toEqual({ tonic: 'Fs', minor: true });
		expect(parseKey('C minor')).toBeUndefined();
		expect(parseKey('H')).toBeUndefined();
	});
});

describe('keyScale', () => {
	const notes = (text: string) => keyScale(key(text)).join(' ');

	it('is the major scale of a major key', () => {
		expect(notes('C')).toBe('C D E F G A B');
		expect(notes('Eb')).toBe('Eb F G Ab Bb C D');
	});

	it('is the natural minor scale of a minor key', () => {
		expect(notes('Am')).toBe('A B C D E F G');
		expect(notes('F#m')).toBe('Fs Gs A B Cs D E');
	});
});

describe('transposeKey', () => {
	it('spells each key the usual way', () => {
		const up = (text: string, semitones: number) => formatKey(transposeKey(key(text), semitones));
		expect(up('Am', 1)).toBe('B♭m');
		expect(up('Am', 4)).toBe('C♯m');
		expect(up('Am', -1)).toBe('G♯m');
		expect(up('C', 1)).toBe('D♭');
		expect(up('C', 3)).toBe('E♭');
		expect(up('C', 6)).toBe('F♯');
		expect(up('C', 12)).toBe('C');
		expect(up('C', -2)).toBe('B♭');
	});
});

describe('transposeChord', () => {
	it('moves root and bass and keeps the quality', () => {
		expect(transposeChord(parseChord('Dm7/C')!, key('Am'), key('Bm'))).toEqual({
			root: 'E',
			quality: 'm7',
			bass: 'D'
		});
	});

	it('spells chords the way the target key does', () => {
		expect(label('G/B', 'Am', 'Cm')).toBe('B♭/D');
		expect(label('E7', 'Am', 'Cm')).toBe('G7');
		expect(label('F', 'Am', 'C♯m')).toBe('A');
		expect(label('G/B', 'Am', 'C♯m')).toBe('B/D♯');
		expect(label('E7', 'Am', 'G♯m')).toBe('D♯7');
		expect(label('F', 'C', 'D♭')).toBe('G♭');
		expect(label('Am', 'C', 'F♯')).toBe('D♯m');
	});

	it('keeps chromatic chords chromatic', () => {
		expect(label('Bb', 'C', 'D')).toBe('C');
		expect(label('Ab', 'C', 'E')).toBe('C');
		expect(label('F#dim', 'C', 'F')).toBe('Bdim');
	});

	it('never writes a double accidental', () => {
		expect(label('G#dim', 'Am', 'G♯m')).toBe('Gdim');
		expect(label('Db', 'C', 'D♭')).toBe('D');
	});

	it('leaves a chart in its own key alone', () => {
		expect(label('G/B', 'Am')).toBe('G/B');
	});
});

describe('numbers', () => {
	it('counts steps of a major key', () => {
		expect(label('C', 'C', 'C', true)).toBe('1');
		expect(label('F', 'C', 'C', true)).toBe('4');
		expect(label('G7', 'C', 'C', true)).toBe('57');
		expect(label('Am', 'C', 'C', true)).toBe('6m');
		expect(label('Bb', 'C', 'C', true)).toBe('♭7');
		expect(label('F#dim', 'C', 'C', true)).toBe('♯4dim');
		expect(label('G/B', 'C', 'C', true)).toBe('5/7');
	});

	it('counts steps of natural minor in a minor key', () => {
		expect(label('Am', 'Am', 'Am', true)).toBe('1m');
		expect(label('F', 'Am', 'Am', true)).toBe('6');
		expect(label('C', 'Am', 'Am', true)).toBe('3');
		expect(label('G/B', 'Am', 'Am', true)).toBe('7/2');
		expect(label('E7', 'Am', 'Am', true)).toBe('57');
		expect(noteNumber('Gs', key('Am'))).toBe('♯7');
		expect(noteNumber('Bb', key('Am'))).toBe('♭2');
	});

	it('reads the same in every key', () => {
		expect(label('G/B', 'Am', 'Cm', true)).toBe('7/2');
	});
});
