import type { Section, Song } from './parse.js';

// SECTION KINDS

/** The five section colours of the design: intro and outro share one. */
export const SECTION_KINDS = ['edge', 'verse', 'pre', 'chorus', 'bridge'] as const;

export type SectionKind = (typeof SECTION_KINDS)[number];

const BY_NAME: [RegExp, SectionKind][] = [
	[/^(intro|outro|ending|coda|tag)/i, 'edge'],
	[/^pre/i, 'pre'],
	[/^(verse|strophe)/i, 'verse'],
	[/^(chorus|refrain|hook)/i, 'chorus'],
	[/^(bridge|solo|interlude|instrumental|break|middle)/i, 'bridge']
];

/**
 * Which colour a section gets, so the shape of a song is readable from the colours alone. A
 * section named like a usual song part gets that part's colour; any other takes the next one
 * in turn.
 */
export function sectionKind(song: Song, section: Section): SectionKind {
	const named = BY_NAME.find(([pattern]) => pattern.test(section.name))?.[1];
	return named ?? SECTION_KINDS[(song.sections.indexOf(section) + 1) % SECTION_KINDS.length];
}
