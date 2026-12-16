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
	role: ToneRole;
};

/**
 * What a note does for its chord, which decides whether a player can leave it out:
 * - `core`: the third and the seventh, which say what kind of chord it is;
 * - `colour`: a note the symbol asks for by name (a 9, a 13, a sus4, a changed fifth);
 * - `root`: needed by the band, though not from every player;
 * - `spare`: the plain fifth, and a 9 that a 13 only implies. These add little.
 */
export type ToneRole = 'core' | 'colour' | 'root' | 'spare';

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
function readQuality(
	quality: string
): { steps: string[]; name: string; implied: string[] } | undefined {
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

	// An 11 or a 13 brings the 9 along without asking for it.
	const implied = (size === '11' || size === '13') && places.get(9) === '9' ? ['9'] : [];

	return {
		steps: [...places.values()],
		name: [name, ...changes].filter(Boolean).join(', '),
		implied
	};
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

function roleOf(step: string, steps: string[], implied: string[]): ToneRole {
	if (step === '1') return 'root';
	if (/^[♭𝄫]?[37]$/u.test(step)) return 'core';
	// A suspended chord has a 2 or a 4 where its third would be.
	if ((step === '2' || step === '4') && !steps.some((other) => /^♭?3$/u.test(other))) return 'core';
	if (step === '5' || implied.includes(step)) return 'spare';
	return 'colour';
}

/**
 * The notes a chord symbol stands for, from the root up, or undefined when its quality is not
 * understood. The bass of a slash chord is not among them unless the chord has that note anyway.
 */
export function chordNotes(chord: ChordSymbol): ChordTone[] | undefined {
	const read = readQuality(chord.quality);
	if (!read) return undefined;

	const tones = read.steps
		.map((step): ChordTone => {
			const [interval, semitones] = STEPS[step];
			const role = roleOf(step, read.steps, read.implied);
			return { step, note: transpose(chord.root, interval), semitones, role };
		})
		.sort((a, b) => a.semitones - b.semitones);

	// A plain triad has too little without its fifth, so there the fifth counts.
	const kept = tones.filter((tone) => tone.role === 'core' || tone.role === 'colour');
	const fifth = tones.find((tone) => tone.step === '5');
	if (kept.length < 2 && fifth) fifth.role = 'core';
	return tones;
}

// PLAYING LESS

// Chords a player knows the shape of, by their semitones from the root.
const SHAPES: [number[], string][] = [
	[[0, 4, 7], ''],
	[[0, 3, 7], 'm'],
	[[0, 3, 6], '°'],
	[[0, 4, 8], '+'],
	[[0, 4, 7, 11], 'Δ7'],
	[[0, 3, 7, 10], 'm7'],
	[[0, 4, 7, 10], '7'],
	[[0, 3, 6, 10], 'ø']
];

/** How to play a chord with fewer notes when a bass player has its lowest note. */
export type Voicing = {
	/** The notes that are enough: the core and the colours. */
	enough: ChordTone[];
	/** The chord without its root, when that is a chord the player knows by another name. */
	shape?: { name: string; tones: ChordTone[] };
};

/**
 * What a player can leave out of a chord in a band, or undefined when there is nothing to leave
 * out. With a bass player on the root, the root can go, and so can the notes that add little.
 * In a slash chord the bass plays another note, so the root stays.
 */
export function voicing(chord: ChordSymbol): Voicing | undefined {
	const tones = chordNotes(chord);
	if (!tones) return undefined;

	const slash = chord.bass !== undefined && chord.bass !== chord.root;
	const enough = tones.filter((tone) => tone.role !== 'spare' && (slash || tone.role !== 'root'));
	if (enough.length < 2 || enough.length === tones.length) return undefined;

	const rootless = tones.filter((tone) => tone.role !== 'root');
	const pattern = rootless.map((tone) => tone.semitones - rootless[0].semitones).join();
	const known = slash ? undefined : SHAPES.find(([semitones]) => semitones.join() === pattern);
	return {
		enough,
		...(known ? { shape: { name: format(rootless[0].note) + known[1], tones: rootless } } : {})
	};
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Where a note sits in the octave: semitones above C, 0 to 11. */
export function semitoneOf(pitchClass: PitchClass): number {
	const sharps = pitchClass.split('s').length - 1;
	const flats = pitchClass.slice(1).split('b').length - 1;
	return (LETTERS[pitchClass[0]] + sharps - flats + 12) % 12;
}
