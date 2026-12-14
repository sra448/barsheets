import {
	format,
	type Interval,
	isSamePitchClass,
	MINOR_ROOTS,
	type PitchClass,
	ROOTS,
	scaleTones,
	toPitch,
	toPitchClass,
	transpose,
	transposeSemitones
} from '../theory/index.js';
import { wrapIndex } from '../utils.js';
import { type ChordSymbol, noteToText, parseNote, shortQuality } from './chord.js';

// KEYS

/** The key a chart is written in: a tonic, major or minor. */
export type Key = {
	tonic: PitchClass;
	minor: boolean;
};

/** Reads a key as the header writes it ('Am', 'Bb', 'F#m'), or undefined if it is not one. */
export function parseKey(text: string): Key | undefined {
	const match = /^(.+?)(m|min|minor)?$/u.exec(text.trim());
	const tonic = match ? parseNote(match[1]) : undefined;
	return tonic ? { tonic, minor: match?.[2] !== undefined } : undefined;
}

/** Renders a key for display ('B♭m'). */
export function formatKey({ tonic, minor }: Key): string {
	return format(tonic) + (minor ? 'm' : '');
}

/** Writes a key back in the text format ('Bbm'). */
export function keyToText({ tonic, minor }: Key): string {
	return noteToText(tonic) + (minor ? 'm' : '');
}

/**
 * Moves a key by N semitones. The new tonic is spelled the way that key is usually written
 * (E♭ major rather than D♯ major, C♯ minor rather than D♭ minor).
 */
export function transposeKey(key: Key, semitones: number): Key {
	if (wrapIndex(semitones, 12) === 0) return key;
	const index = ROOTS.findIndex((root) => isSamePitchClass(root, key.tonic));
	const roots = key.minor ? MINOR_ROOTS : ROOTS;
	return { tonic: roots[wrapIndex(index + semitones, 12)], minor: key.minor };
}

// SCALE

/** The notes of the key's own scale, from the tonic up: major, or natural minor in a minor key. */
export function keyScale({ tonic, minor }: Key): PitchClass[] {
	return scaleTones(tonic, minor ? 'naturalMinor' : 'major');
}

// TRANSPOSING

// Every way to name the distance between two tonics within an octave.
const INTERVALS: Interval[] = [
	['P1', 'A1'],
	['m2', 'M2', 'A2', 'd2'],
	['m3', 'M3', 'A3', 'd3'],
	['P4', 'A4', 'd4'],
	['P5', 'd5', 'A5'],
	['m6', 'M6', 'A6', 'd6'],
	['m7', 'M7', 'A7', 'd7']
].flat() as Interval[];

/** The interval that carries one pitch class up to another, respecting how both are spelled. */
function intervalBetween(from: PitchClass, to: PitchClass): Interval | undefined {
	return INTERVALS.find((interval) => transpose(from, interval) === to);
}

/** Respells a double sharp or double flat as the plain note a chart would write (F𝄪 → G). */
function simplify(pitchClass: PitchClass): PitchClass {
	if (pitchClass.endsWith('ss')) return toPitchClass(transposeSemitones(toPitch(pitchClass), 0));
	if (pitchClass.endsWith('bb')) {
		return ROOTS.find((root) => isSamePitchClass(root, pitchClass)) ?? pitchClass;
	}
	return pitchClass;
}

/**
 * Moves a chord from one key to another. Root and bass travel by the interval between the two
 * tonics, so each note keeps its role in the key and gets the spelling that goes with it: the
 * G/B of A minor becomes B♭/D in C minor, not A♯/D.
 */
export function transposeChord(chord: ChordSymbol, from: Key, to: Key): ChordSymbol {
	if (from.tonic === to.tonic) return chord;
	const interval = intervalBetween(from.tonic, to.tonic);
	if (!interval) return chord;

	const move = (pitchClass: PitchClass) => simplify(transpose(pitchClass, interval));
	return {
		...chord,
		root: move(chord.root),
		...(chord.bass ? { bass: move(chord.bass) } : {})
	};
}

// NUMBERS

/**
 * Names a note by its step in the key ('1', '4', '♭7'). Steps are counted against the key's own
 * scale — major, or natural minor in a minor key — so the notes of the key carry no accidental:
 * in A minor F is 6 and G♯ is ♯7.
 */
export function noteNumber(pitchClass: PitchClass, key: Key): string {
	const interval = intervalBetween(key.tonic, pitchClass);
	if (!interval) return format(pitchClass);

	const quality = interval[0];
	const step = Number(interval.slice(1));
	// The steps natural minor lowers, where a minor interval is the plain one.
	const lowered = key.minor && (step === 3 || step === 6 || step === 7);
	const accidental = lowered
		? { M: '♯', m: '', d: '♭', A: '♯' }[quality]
		: { P: '', M: '', m: '♭', d: '♭', A: '♯' }[quality];
	return (accidental ?? '') + step;
}

// LABELS

/** A chord as a view shows it: root and bass already rendered, quality in its compact form. */
export type ChordLabel = {
	root: string;
	quality: string;
	bass?: string;
};

/**
 * What to show for a chord of a chart written in `written`, viewed in `shown`: letter names in
 * the shown key, or — with `numbers` — steps of the key, which read the same in every key.
 */
export function chordLabel(
	chord: ChordSymbol,
	written: Key | undefined,
	shown: Key | undefined = written,
	numbers = false
): ChordLabel {
	if (numbers && written) {
		return {
			root: noteNumber(chord.root, written),
			quality: shortQuality(chord.quality),
			...(chord.bass ? { bass: noteNumber(chord.bass, written) } : {})
		};
	}
	const { root, quality, bass } = written && shown ? transposeChord(chord, written, shown) : chord;
	return {
		root: format(root),
		quality: shortQuality(quality),
		...(bass ? { bass: format(bass) } : {})
	};
}
