import { describe, expect, it } from 'vitest';
import { parseChord } from './chord.js';
import { chordNotes, semitoneOf, voicing } from './notes.js';

const notes = (chord: string) =>
	chordNotes(parseChord(chord)!)
		?.map((tone) => tone.note)
		.join(' ');
const steps = (chord: string) =>
	chordNotes(parseChord(chord)!)
		?.map((tone) => tone.step)
		.join(' ');

describe('chordNotes', () => {
	it('spells triads', () => {
		expect(notes('C')).toBe('C E G');
		expect(notes('Am')).toBe('A C E');
		expect(notes('Bdim')).toBe('B D F');
		expect(notes('Caug')).toBe('C E Gs');
		expect(notes('Eb')).toBe('Eb G Bb');
	});

	it('replaces the third in a sus chord', () => {
		expect(notes('Bsus4')).toBe('B E Fs');
		expect(steps('Bsus4')).toBe('1 4 5');
		expect(notes('Dsus2')).toBe('D E A');
		expect(notes('Esus')).toBe('E A B');
		expect(notes('G7sus4')).toBe('G C D F');
	});

	it('spells sevenths', () => {
		expect(notes('E7')).toBe('E Gs B D');
		expect(notes('Fmaj7')).toBe('F A C E');
		expect(notes('Dm7')).toBe('D F A C');
		expect(notes('Am(maj7)')).toBe('A C E Gs');
		expect(notes('Bm7b5')).toBe('B D F A');
		expect(notes('Cdim7')).toBe('C Eb Gb Bbb');
		expect(steps('Cdim7')).toBe('1 ♭3 ♭5 𝄫7');
	});

	it('stacks sixths, ninths and beyond', () => {
		expect(notes('C6')).toBe('C E G A');
		expect(notes('C6/9')).toBe('C E G A D');
		expect(notes('Cadd9')).toBe('C E G D');
		expect(notes('G9')).toBe('G B D F A');
		expect(notes('Cmaj9')).toBe('C E G B D');
		expect(notes('G13')).toBe('G B D F A E');
		expect(notes('C7(b9,#11)')).toBe('C E G Bb Db Fs');
		expect(steps('E7#9')).toBe('1 3 5 ♭7 ♯9');
	});

	it('leaves the bass of a slash chord out', () => {
		expect(notes('Am/G')).toBe('A C E');
	});

	it('drops the third of a power chord', () => {
		expect(notes('C5')).toBe('C G');
	});

	it('gives up on a quality it does not understand', () => {
		expect(notes('C7alt')).toBeUndefined();
	});
});

describe('semitoneOf', () => {
	it('counts semitones above C', () => {
		expect(['C', 'Fs', 'Bb', 'B', 'Cb', 'Bs'].map((note) => semitoneOf(note as never))).toEqual([
			0, 6, 10, 11, 11, 0
		]);
	});
});

describe('voicing', () => {
	const of = (text: string) => voicing(parseChord(text)!);
	const notes = (tones: { note: string }[] | undefined) =>
		tones?.map((tone) => tone.note).join(' ');

	it('keeps the third and the seventh, and drops the root and the fifth', () => {
		expect(notes(of('Dm7')?.enough)).toBe('F C');
		expect(notes(of('G7')?.enough)).toBe('B F');
		expect(notes(of('Cmaj7')?.enough)).toBe('E B');
	});

	it('names the chord that is left without the root', () => {
		expect(of('Dm7')?.shape?.name).toBe('F');
		expect(of('Cmaj7')?.shape?.name).toBe('Em');
		expect(of('G7')?.shape?.name).toBe('B°');
		expect(of('Dm9')?.shape?.name).toBe('FΔ7');
		expect(notes(of('Dm7')?.shape?.tones)).toBe('F A C');
	});

	it('keeps the colours a chord is named for, but not a 9 that a 13 only implies', () => {
		expect(notes(of('A13')?.enough)).toBe('Cs G Fs');
		expect(notes(of('A9')?.enough)).toBe('Cs G B');
		expect(notes(of('E7#9')?.enough)).toBe('Gs D Fss');
		expect(of('A13')?.shape).toBeUndefined();
	});

	it('keeps a changed fifth and a suspended fourth', () => {
		expect(notes(of('Bm7b5')?.enough)).toBe('D F A');
		expect(notes(of('C+')?.enough)).toBe('E Gs');
		expect(notes(of('G7sus4')?.enough)).toBe('C F');
	});

	it('keeps the fifth of a plain triad', () => {
		expect(notes(of('C')?.enough)).toBe('E G');
		expect(notes(of('Am')?.enough)).toBe('C E');
		expect(notes(of('Bsus4')?.enough)).toBe('E Fs');
	});

	it('keeps the root of a slash chord, which the bass does not play', () => {
		expect(notes(of('Dm7/G')?.enough)).toBe('D F C');
		expect(of('Dm7/G')?.shape).toBeUndefined();
		expect(of('C/E')).toBeUndefined();
	});

	it('has nothing to drop from a power chord', () => {
		expect(of('E5')).toBeUndefined();
	});
});
