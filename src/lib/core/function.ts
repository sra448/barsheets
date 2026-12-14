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

/** The function of the key's own chord on a step of its scale (1 to 7). */
export function stepFunction(step: number, key: Key): HarmonicFunction {
	return key.minor ? MINOR[step][0].function : MAJOR[step].function;
}

// CHORDS FROM OUTSIDE THE KEY

// Roots that are no step of the key, where a chord built on them is usually borrowed from the
// key's other mode and does the job of the chord it stands in for.
const BORROWED_MAJOR: Record<string, HarmonicFunction> = {
	'♭2': S,
	'♭3': T,
	'♭6': S,
	'♭7': S
};
const BORROWED_MINOR: Record<string, HarmonicFunction> = { '♭2': S, '♯6': S };

/** The function of a chord, and whether it is a chord of the key or one from outside it. */
export type ChordRole = {
	function: HarmonicFunction;
	outside: boolean;
};

/**
 * The job a chord does in a key, also for chords from outside it, where that can be told from
 * the chord alone. These are rules of thumb, not analysis:
 * - a dominant seventh the key does not have is tension aimed at some other chord (D7 in C major
 *   leads to G), and so is a major chord where a major key has a minor one;
 * - any other chord on a step of the key does what that step's own chord does, altered: Cm in
 *   E minor stands where C would, a darker subdominant;
 * - chords on a few other roots are borrowed from the parallel key (B♭ in C major).
 * Undefined when none of this applies.
 */
export function chordRole(chord: ChordSymbol, key: Key): ChordRole | undefined {
	const own = chordFunction(chord, key);
	if (own) return { function: own, outside: false };

	const step = noteNumber(chord.root, key);
	const roles = key.minor ? (MINOR[step] ?? []) : MAJOR[step] ? [MAJOR[step]] : [];
	if (roles.length === 0) {
		const borrowed = (key.minor ? BORROWED_MINOR : BORROWED_MAJOR)[step];
		return borrowed && { function: borrowed, outside: true };
	}

	const major = third(chord.quality) === 'major';
	const secondaryDominant =
		(major && seventh(chord.quality) === 'dominant' && step !== '4') ||
		(major && (key.minor ? step === '2' : ['2', '3', '6'].includes(step)));
	return { function: secondaryDominant ? D : roles[0].function, outside: true };
}
