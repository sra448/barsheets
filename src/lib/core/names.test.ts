import { describe, expect, it } from 'vitest';
import { parseChord, shortQuality } from './chord.js';
import { chordName } from './notes.js';

const name = (text: string) => {
	const chord = parseChord(text);
	return chord && chordName(chord);
};

describe('shortQuality', () => {
	it.each([
		['maj7', 'Δ7'],
		['M9', 'Δ9'],
		['m(maj7)', 'mΔ7'],
		['maj', ''],
		['aug', '+'],
		['aug7', '+7'],
		['dim7', '°7'],
		['m7b5', 'ø'],
		['sus4', 'sus'],
		['7sus4', '7sus'],
		['sus2', 'sus2'],
		['min7', 'm7'],
		['m7', 'm7'],
		['add9', 'add9'],
		['', '']
	])('%s → %s', (long, short) => {
		expect(shortQuality(long)).toBe(short);
	});
});

describe('chordName', () => {
	it.each([
		['C', 'C major'],
		['Am', 'A minor'],
		['Bsus4', 'B suspended fourth'],
		['Dsus2', 'D suspended second'],
		['G7', 'G dominant seventh'],
		['G7sus4', 'G dominant seventh, suspended fourth'],
		['Cmaj7', 'C major seventh'],
		['CΔ', 'C major seventh'],
		['Cmaj9', 'C major ninth'],
		['Em7', 'E minor seventh'],
		['Am(maj7)', 'A minor major seventh'],
		['Bdim', 'B diminished'],
		['Bdim7', 'B diminished seventh'],
		['Bm7b5', 'B half-diminished seventh'],
		['Bø', 'B half-diminished seventh'],
		['C+', 'C augmented'],
		['Caug7', 'C augmented seventh'],
		['C6', 'C sixth'],
		['Am6', 'A minor sixth'],
		['C69', 'C six-nine'],
		['Cadd9', 'C added ninth'],
		['E7#9', 'E dominant seventh, sharp ninth'],
		['E5', 'E fifth (power chord)'],
		['F#m7/E', 'F♯ minor seventh over E'],
		['G13', 'G dominant thirteenth']
	])('%s is %s', (text, words) => {
		expect(name(text)).toBe(words);
	});
});
