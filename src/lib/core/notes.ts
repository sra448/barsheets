import { format, type Interval, type PitchClass, transpose } from '../theory/index.js';
import type { ChordSymbol } from './chord.js';

// THE NOTES OF A CHORD

/** One note of a chord: which step of the chord it is, and how far above the root it sits. */
export type ChordTone = {
	/** The step as players name it ('1', '♭3', '♯11'). */
	step: string;
	note: PitchClass;
	/** Semitones above the root, with 9ths, 11ths and 13ths above the octave. */
	semitones: number;
};

const STEPS: Record<string, [Interval, number]> = {
	'1': ['P1', 0],
	'2': ['M2', 2],
	'♭3': ['m3', 3],
	'3': ['M3', 4],
	'4': ['P4', 5],
	'♭5': ['d5', 6],
	'5': ['P5', 7],
	'♯5': ['A5', 8],
	'6': ['M6', 9],
	'𝄫7': ['d7', 9],
	'♭7': ['m7', 10],
	'7': ['M7', 11],
	'♭9': ['m9', 13],
	'9': ['M9', 14],
	'♯9': ['A9', 15],
	'11': ['P11', 17],
	'♯11': ['A11', 18],
	'♭13': ['m13', 20],
	'13': ['M13', 21]
};

const ORDINALS: Record<string, string> = {
	'2': 'second',
	'3': 'third',
	'4': 'fourth',
	'5': 'fifth',
	'6': 'sixth',
	'7': 'seventh',
	'9': 'ninth',
	'11': 'eleventh',
	'13': 'thirteenth'
};

/**
 * Reads a quality as written ('m7', 'sus4', 'maj9', '7b9') into the steps of the chord and its
 * name in words, or undefined when some part of it is not understood. Each place in the chord
 * (third, fifth, seventh, …) holds one step, so 'sus4' replaces the third and 'b5' the fifth.
 */
function readQuality(quality: string): { steps: string[]; name: string } | undefined {
	const places = new Map<number, string>([
		[1, '1'],
		[3, '3'],
		[5, '5']
	]);
	let rest = quality.replace(/[(),/\s]/gu, '');
	const take = (pattern: RegExp): string | undefined => {
		const match = pattern.exec(rest);
		if (match) rest = rest.slice(match[0].length);
		return match?.[1] ?? match?.[0];
	};

	// The kind of chord: major unless it says otherwise.
	let majorSeventh = false;
	let diminished = false;
	let kind = 'major';
	if (take(/^(maj|Maj|M|Δ)/u)) {
		majorSeventh = true;
		if (quality === 'Δ') places.set(7, '7');
	} else if (take(/^(min|m|-)/u)) {
		places.set(3, '♭3');
		kind = 'minor';
		majorSeventh = take(/^(maj|Maj|M|Δ)/u) !== undefined;
	} else if (take(/^(dim|°|o)/u)) {
		places.set(3, '♭3').set(5, '♭5');
		kind = 'diminished';
		diminished = true;
	} else if (take(/^ø/u)) {
		places.set(3, '♭3').set(5, '♭5').set(7, '♭7');
		kind = 'half-diminished seventh';
		take(/^7/u);
	} else if (take(/^(aug|\+)/u)) {
		places.set(5, '♯5');
		kind = 'augmented';
	}

	// How far the chord is stacked: a 9 implies the 7, a 13 the 7 and the 9.
	const size = take(/^(13|11|9|7|69|6|5)/u);
	const seventh = diminished ? '𝄫7' : majorSeventh ? '7' : '♭7';
	if (size === '5') places.delete(3);
	if (size === '6' || size === '69') places.set(6, '6');
	if (size === '69') places.set(9, '9');
	if (size === '7' || size === '9' || size === '11' || size === '13') places.set(7, seventh);
	if (size === '9' || size === '11' || size === '13') places.set(9, '9');
	if (size === '11') places.set(11, '11');
	if (size === '13') places.set(13, '13');

	// The name of the chord so far: 'minor', 'dominant seventh', 'major ninth', 'sixth'.
	const words: string[] = [];
	const stacked = places.has(7) && !kind.startsWith('half');
	if (size === '5') words.push('fifth (power chord)');
	else if (kind === 'major' && stacked) words.push(majorSeventh ? 'major' : 'dominant');
	else if (kind === 'minor' && majorSeventh && stacked) words.push('minor major');
	else if (kind !== 'major' || (size === undefined && !stacked)) words.push(kind);
	else if (majorSeventh && !stacked) words.push('major');
	if (stacked) words.push(ORDINALS[size ?? '7']);
	if (size === '6') words.push('sixth');
	if (size === '69') words.push('six-nine');
	const changes: string[] = [];

	// Whatever follows changes single notes.
	while (rest !== '') {
		let step: string | undefined;
		if ((step = take(/^sus(2|4)?/u)) !== undefined) {
			places.delete(3);
			if (step === '2') places.set(2, '2');
			else places.set(4, '4');
			changes.push(`suspended ${ORDINALS[step ?? '4']}`);
		} else if ((step = take(/^add(2|4|6|9|11|13)/u)) !== undefined) {
			places.set(Number(step), step);
			changes.push(`added ${ORDINALS[step]}`);
		} else if ((step = take(/^(?:no|omit)(3|5)/u)) !== undefined) {
			places.delete(Number(step));
			changes.push(`no ${ORDINALS[step]}`);
		} else if ((step = take(/^[b♭](5|9|13)/u)) !== undefined) {
			places.set(Number(step), '♭' + step);
			changes.push(`flat ${ORDINALS[step]}`);
		} else if ((step = take(/^[#♯](5|9|11)/u)) !== undefined) {
			places.set(Number(step), '♯' + step);
			changes.push(`sharp ${ORDINALS[step]}`);
		} else {
			return undefined;
		}
	}

	// A minor seventh with a flat fifth has a name of its own.
	let name = words.join(' ');
	if (name === 'minor seventh' && changes[0] === 'flat fifth') {
		name = 'half-diminished seventh';
		changes.shift();
	}
	// 'C suspended fourth' and 'C added ninth' say it all; 'major' would only be in the way.
	if (name === 'major' && /^(suspended|added)/u.test(changes[0] ?? '')) name = '';

	return { steps: [...places.values()], name: [name, ...changes].filter(Boolean).join(', ') };
}

/**
 * A chord's name in words ('B suspended fourth', 'C major seventh over E'), or undefined when
 * its quality is not understood.
 */
export function chordName(chord: ChordSymbol): string | undefined {
	const name = readQuality(chord.quality)?.name;
	if (name === undefined) return undefined;
	const over = chord.bass && chord.bass !== chord.root ? ` over ${format(chord.bass)}` : '';
	return `${format(chord.root)} ${name}${over}`;
}

/**
 * The notes a chord symbol stands for, from the root up, or undefined when its quality is not
 * understood. The bass of a slash chord is not among them unless the chord has that note anyway.
 */
export function chordNotes(chord: ChordSymbol): ChordTone[] | undefined {
	return readQuality(chord.quality)
		?.steps.map((step) => {
			const [interval, semitones] = STEPS[step];
			return { step, note: transpose(chord.root, interval), semitones };
		})
		.sort((a, b) => a.semitones - b.semitones);
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Where a note sits in the octave: semitones above C, 0 to 11. */
export function semitoneOf(pitchClass: PitchClass): number {
	const sharps = pitchClass.split('s').length - 1;
	const flats = pitchClass.slice(1).split('b').length - 1;
	return (LETTERS[pitchClass[0]] + sharps - flats + 12) % 12;
}
