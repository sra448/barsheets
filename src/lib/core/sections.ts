import type { Section } from './parse.js';

// SECTION KINDS

/**
 * How heavily a section is drawn. Sections are told apart by weight, not colour: the chorus is
 * the heaviest, verses come next, and every other part is light.
 */
export type SectionKind = 'chorus' | 'verse' | 'other';

/**
 * The weight of a section's badge and flow pill, so the shape of a song is readable from the
 * flow at a glance. It goes by the section's name.
 */
export function sectionKind(section: Section): SectionKind {
	if (/^(chorus|refrain|hook)/i.test(section.name)) return 'chorus';
	if (/^(verse|strophe)/i.test(section.name)) return 'verse';
	return 'other';
}
