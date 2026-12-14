import { format, type PitchClass } from '../theory/index.js';

// CHORD SYMBOLS

/**
 * What a chart writes for a chord: a root, the quality exactly as typed ('m7', 'sus4', 'maj7'),
 * and an optional bass note. Only root and bass are understood — they are what transposing
 * changes — so any quality a player cares to write survives untouched.
 */
export type ChordSymbol = {
	root: PitchClass;
	quality: string;
	bass?: PitchClass;
};

const NOTE = '([A-G])([#b♯♭]?)';
const CHORD = new RegExp(`^${NOTE}(.*?)(?:/${NOTE})?$`, 'u');

// The pieces a quality may be built from. Loose on purpose: it only has to tell 'm7b5' and
// '6/9' from typos like 'Gx'.
const QUALITY = /^(?:maj|min|dim|aug|sus|add|alt|omit|no|m|M|Δ|°|ø|\+|-|[#b♯♭]|\d+|\/\d+|[(),])*$/u;

function pitchClass(letter: string, accidental: string): PitchClass {
	const suffix = accidental === '#' || accidental === '♯' ? 's' : accidental === '' ? '' : 'b';
	return (letter + suffix) as PitchClass;
}

/** Reads a note name as typed ('F#', 'Bb', 'E♭'), or undefined if it is not one. */
export function parseNote(text: string): PitchClass | undefined {
	const match = new RegExp(`^${NOTE}$`, 'u').exec(text);
	return match ? pitchClass(match[1], match[2]) : undefined;
}

/** Splits a chord symbol into root, quality and bass ('F#m7/E'), or undefined if it is not one. */
export function parseChord(text: string): ChordSymbol | undefined {
	const match = CHORD.exec(text);
	if (!match) return undefined;

	const [, rootLetter, rootAccidental, quality, bassLetter, bassAccidental] = match;
	if (!QUALITY.test(quality)) return undefined;

	const chord: ChordSymbol = { root: pitchClass(rootLetter, rootAccidental), quality };
	if (bassLetter) chord.bass = pitchClass(bassLetter, bassAccidental);
	return chord;
}

/**
 * The compact way to show a quality, whatever way it was typed: Δ for a major seventh, + for
 * augmented, ° for diminished, ø for half-diminished, and 'sus' for 'sus4'. Display only.
 */
export function shortQuality(quality: string): string {
	if (/^(?:m|min|-)7\(?[b♭]5\)?$/u.test(quality) || quality === 'ø7') return 'ø';
	return quality
		.replace(/^min/u, 'm')
		.replace(/\(?(?:maj|Maj|M|Δ)(7|9|11|13)\)?/u, 'Δ$1')
		.replace(/^(?:maj|Maj|M)$/u, '')
		.replace(/^aug/u, '+')
		.replace(/^dim/u, '°')
		.replace(/sus4(?![a-z])/u, 'sus');
}

/**
 * Renders a chord symbol for display, with proper accidental glyphs on root and bass and the
 * quality in its compact form.
 */
export function formatChord({ root, quality, bass }: ChordSymbol): string {
	return format(root) + shortQuality(quality) + (bass ? '/' + format(bass) : '');
}

/** Writes a pitch class the way the text format spells it ('Fs' → 'F#'). */
export function noteToText(pitchClass: PitchClass): string {
	return pitchClass.replace(/s/g, '#');
}

/** Writes a chord symbol back in the text format ('F#m7/E'). */
export function chordToText({ root, quality, bass }: ChordSymbol): string {
	return noteToText(root) + quality + (bass ? '/' + noteToText(bass) : '');
}
