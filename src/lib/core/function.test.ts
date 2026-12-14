import { describe, expect, it } from 'vitest';
import { parseChord } from './chord.js';
import { chordFunction, chordRole, stepFunction } from './function.js';
import { parseKey } from './key.js';

const fn = (chord: string, key: string) => chordFunction(parseChord(chord)!, parseKey(key)!);
const role = (chord: string, key: string) => {
	const found = chordRole(parseChord(chord)!, parseKey(key)!);
	return found && (found.outside ? 'outside ' : '') + found.function;
};

describe('chordFunction', () => {
	it('sorts the chords of a major key into three functions', () => {
		expect(['C', 'Em', 'Am'].map((chord) => fn(chord, 'C'))).toEqual(['tonic', 'tonic', 'tonic']);
		expect(['F', 'Dm'].map((chord) => fn(chord, 'C'))).toEqual(['subdominant', 'subdominant']);
		expect(['G', 'Bdim'].map((chord) => fn(chord, 'C'))).toEqual(['dominant', 'dominant']);
	});

	it('sorts the chords of a minor key, with the major chord on 5', () => {
		expect(['Am', 'C'].map((chord) => fn(chord, 'Am'))).toEqual(['tonic', 'tonic']);
		expect(['Dm', 'F', 'Bdim'].map((chord) => fn(chord, 'Am'))).toEqual([
			'subdominant',
			'subdominant',
			'subdominant'
		]);
		expect(['E', 'E7', 'Em', 'G', 'G#dim'].map((chord) => fn(chord, 'Am'))).toEqual([
			'dominant',
			'dominant',
			'dominant',
			'dominant',
			'dominant'
		]);
	});

	it('reads through sevenths, slash chords and chords without a third', () => {
		expect(fn('Cmaj7', 'C')).toBe('tonic');
		expect(fn('Dm7', 'C')).toBe('subdominant');
		expect(fn('G7', 'C')).toBe('dominant');
		expect(fn('G/B', 'C')).toBe('dominant');
		expect(fn('Bm7b5', 'C')).toBe('dominant');
		expect(fn('Gsus4', 'C')).toBe('dominant');
		expect(fn('C5', 'C')).toBe('tonic');
	});

	it('is the same in every key', () => {
		expect(fn('Bb', 'F')).toBe('subdominant');
		expect(fn('C#7', 'F#m')).toBe('dominant');
	});

	it('has no function for chords from outside the key', () => {
		expect(fn('D', 'C')).toBeUndefined(); // major where the key has minor
		expect(fn('D7', 'C')).toBeUndefined(); // secondary dominant
		expect(fn('C7', 'C')).toBeUndefined(); // B♭ is not in the key
		expect(fn('Bb', 'C')).toBeUndefined(); // borrowed
		expect(fn('Fm', 'C')).toBeUndefined();
		expect(fn('Caug', 'C')).toBeUndefined();
		expect(fn('A', 'Am')).toBeUndefined();
	});
});

describe('chordRole', () => {
	it('gives the chords of the key their function', () => {
		expect(role('F', 'C')).toBe('subdominant');
		expect(role('E7', 'Am')).toBe('dominant');
	});

	it('gives an altered chord the job of the chord it stands in for', () => {
		expect(role('Cm7', 'Em')).toBe('outside subdominant');
		expect(role('Fm', 'C')).toBe('outside subdominant');
		expect(role('D', 'Am')).toBe('outside subdominant');
		expect(role('A', 'Am')).toBe('outside tonic');
	});

	it('reads secondary dominants as tension', () => {
		expect(role('D7', 'C')).toBe('outside dominant');
		expect(role('E', 'C')).toBe('outside dominant');
		expect(role('C7', 'C')).toBe('outside dominant');
		expect(role('A7', 'Am')).toBe('outside dominant');
		expect(role('B7', 'Am')).toBe('outside dominant');
	});

	it('knows the usual borrowed roots', () => {
		expect(role('Bb', 'C')).toBe('outside subdominant');
		expect(role('Ab', 'C')).toBe('outside subdominant');
		expect(role('Eb', 'C')).toBe('outside tonic');
		expect(role('Bb', 'Am')).toBe('outside subdominant');
	});

	it('has nothing to say about the rest', () => {
		expect(role('F#', 'C')).toBeUndefined();
		expect(role('C#m', 'Am')).toBeUndefined();
	});
});

describe('stepFunction', () => {
	const steps = (minor: boolean) =>
		[1, 2, 3, 4, 5, 6, 7].map((step) => stepFunction(step, { tonic: 'C', minor })[0]).join('');

	it('gives the function of the chord on each step', () => {
		expect(steps(false)).toBe('tstsdtd');
		expect(steps(true)).toBe('tstsdsd');
	});
});
