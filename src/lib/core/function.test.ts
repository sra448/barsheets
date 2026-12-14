import { describe, expect, it } from 'vitest';
import { parseChord } from './chord.js';
import { chordFunction } from './function.js';
import { parseKey } from './key.js';

const fn = (chord: string, key: string) => chordFunction(parseChord(chord)!, parseKey(key)!);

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
