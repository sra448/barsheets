import type { ChordSymbol } from './chord.js';
import { type Key, noteNumber } from './key.js';

// HARMONIC FUNCTION

/**
 * What a chord does in its key: rest (tonic), movement away (subdominant) or tension that wants
 * to resolve (dominant).
 */
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

type Third = 'major' | 'minor' | 'diminished';
type Seventh = 'dominant' | 'major' | undefined;

/** What a quality, as written, says about the chord's third; undefined when it has none. */
function third(quality: string): Third | 'other' | undefined {
	if (/^(dim|°|o|ø|m7b5|m7♭5|min7b5)/u.test(quality)) return 'diminished';
	if (/^(aug|\+)/u.test(quality)) return 'other';
	if (/sus/u.test(quality) || quality === '5') return undefined;
	if (/^(m(?!aj)|-)/u.test(quality)) return 'minor';
	return 'major';
}

/** The kind of seventh a major chord carries, since it decides whether the chord is of the key. */
function seventh(quality: string): Seventh {
	if (/^(maj|M|Δ)/u.test(quality)) return 'major';
	if (/^(7|9|11|13)/u.test(quality)) return 'dominant';
	return undefined;
}

type Role = {
	function: HarmonicFunction;
	third: Third;
	/** The seventh the key gives a major chord on this step. */
	seventh?: Seventh;
};

const T = 'tonic';
const S = 'subdominant';
const D = 'dominant';

// The chords each key is made of, by the step of their root.
const MAJOR: Record<string, Role> = {
	'1': { function: T, third: 'major', seventh: 'major' },
	'2': { function: S, third: 'minor' },
	'3': { function: T, third: 'minor' },
	'4': { function: S, third: 'major', seventh: 'major' },
	'5': { function: D, third: 'major', seventh: 'dominant' },
	'6': { function: T, third: 'minor' },
	'7': { function: D, third: 'diminished' }
};

// Natural minor, plus the two chords minor keys borrow for a stronger pull home: the major
// chord on 5 and the diminished chord on the raised 7.
const MINOR: Record<string, Role[]> = {
	'1': [{ function: T, third: 'minor' }],
	'2': [{ function: S, third: 'diminished' }],
	'3': [{ function: T, third: 'major', seventh: 'major' }],
	'4': [{ function: S, third: 'minor' }],
	'5': [
		{ function: D, third: 'minor' },
		{ function: D, third: 'major', seventh: 'dominant' }
	],
	'6': [{ function: S, third: 'major', seventh: 'major' }],
	'7': [{ function: D, third: 'major', seventh: 'dominant' }],
	'♯7': [{ function: D, third: 'diminished' }]
};

/**
 * The function of a chord in a key, or undefined for a chord from outside the key (a borrowed
 * chord, a secondary dominant). This looks at the chord alone: a chord whose function depends
 * on what surrounds it gets its most common one, so Em in C major counts as tonic.
 */
export function chordFunction(chord: ChordSymbol, key: Key): HarmonicFunction | undefined {
	const step = noteNumber(chord.root, key);
	const roles = key.minor ? (MINOR[step] ?? []) : MAJOR[step] ? [MAJOR[step]] : [];
	const has = third(chord.quality);
	const has7 = seventh(chord.quality);

	const role = roles.find((candidate) => {
		if (has === undefined) return true; // no third: only the root can tell
		if (has !== candidate.third) return false;
		return has !== 'major' || has7 === undefined || has7 === candidate.seventh;
	});
	return role?.function;
}
