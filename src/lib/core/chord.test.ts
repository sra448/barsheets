import { describe, expect, it } from 'vitest';
import { chordToText, formatChord, parseChord } from './chord.js';

describe('parseChord', () => {
	it('reads a bare root', () => {
		expect(parseChord('C')).toEqual({ root: 'C', quality: '' });
	});

	it('reads accidentals, typed or as glyphs', () => {
		expect(parseChord('F#m7')).toEqual({ root: 'Fs', quality: 'm7' });
		expect(parseChord('Bbmaj7')).toEqual({ root: 'Bb', quality: 'maj7' });
		expect(parseChord('E♭')).toEqual({ root: 'Eb', quality: '' });
		expect(parseChord('C♯m')).toEqual({ root: 'Cs', quality: 'm' });
	});

	it('reads a bass note', () => {
		expect(parseChord('G/B')).toEqual({ root: 'G', quality: '', bass: 'B' });
		expect(parseChord('Am/G')).toEqual({ root: 'A', quality: 'm', bass: 'G' });
		expect(parseChord('Ebm7/Bb')).toEqual({ root: 'Eb', quality: 'm7', bass: 'Bb' });
	});

	it('keeps the quality as written', () => {
		for (const quality of ['sus4', 'dim', 'add9', 'm7b5', '7#9', 'maj7(#11)', '+', '°7', '13']) {
			expect(parseChord('E' + quality)?.quality).toBe(quality);
		}
	});

	it('does not mistake a 6/9 chord for a slash chord', () => {
		expect(parseChord('C6/9')).toEqual({ root: 'C', quality: '6/9' });
	});

	it('rejects what is not a chord', () => {
		for (const text of ['Gx', 'H', 'am', 'x2', 'C/', 'C/H', 'hello', '']) {
			expect(parseChord(text)).toBeUndefined();
		}
	});
});

describe('formatChord and chordToText', () => {
	it('shows accidental glyphs but writes ASCII', () => {
		const chord = parseChord('F#m7/C#')!;
		expect(formatChord(chord)).toBe('F♯m7/C♯');
		expect(chordToText(chord)).toBe('F#m7/C#');
		expect(chordToText(parseChord('B♭/D')!)).toBe('Bb/D');
	});
});
