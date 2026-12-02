import type { Bar, Section, Song } from './parse.js';

// THE TIMELINE

/** One pass through a section, as the flow asks for it. */
export type Step = {
	section: Section;
	/** Which time through this section it is (1-based), and how many times the flow plays it. */
	occurrence: number;
	occurrences: number;
	/** Where the step's bars sit in `Timeline.bars`. */
	first: number;
	length: number;
};

/** One bar as it is played. A bar written once is played once per row repeat and flow step. */
export type PlayedBar = {
	/** The bar as written. */
	bar: Bar;
	/** What sounds: the bar itself, or for a `%` the bar it repeats. */
	sounding: Bar;
	step: number;
	/** Position within the step (0-based). */
	index: number;
};

export type Timeline = {
	steps: Step[];
	bars: PlayedBar[];
};

/** A section's bars in playing order, with row repeats written out. */
export function playedBars(section: Section): Bar[] {
	return section.rows.flatMap((row) => Array.from({ length: row.times }, () => row.bars).flat());
}

/**
 * Expands the flow and the row repeats into the full list of bars, start to end. Sections
 * without bars are left out, since there is nothing to stand on while they pass.
 */
export function buildTimeline(song: Song): Timeline {
	const timeline: Timeline = { steps: [], bars: [] };
	const sections = song.flow
		.map((id) => song.sections.find((section) => section.id === id))
		.filter((section) => section !== undefined)
		.filter((section) => section.rows.some((row) => row.bars.length > 0));

	const seen = new Map<Section, number>();
	for (const section of sections) {
		const occurrence = (seen.get(section) ?? 0) + 1;
		seen.set(section, occurrence);

		const bars = playedBars(section);
		const step = timeline.steps.length;
		timeline.steps.push({
			section,
			occurrence,
			occurrences: sections.filter((other) => other === section).length,
			first: timeline.bars.length,
			length: bars.length
		});

		let sounding: Bar | undefined;
		bars.forEach((bar, index) => {
			if (!bar.same || !sounding) sounding = bar;
			timeline.bars.push({ bar, sounding, step, index });
		});
	}

	return timeline;
}

/** How long one bar lasts, in milliseconds. Without a tempo a bar never ends by itself. */
export function barDuration(beats: number, tempo: number | undefined): number {
	return tempo ? (beats * 60_000) / tempo : Infinity;
}

// THE PLAYHEAD

/**
 * Where the band is: `bar` began at `startedAt` (a millisecond timestamp), and time carries the
 * position on from there. A null `startedAt` means the playhead is waiting on `bar`.
 */
export type Playhead = {
	bar: number;
	startedAt: number | null;
};

export type Position = {
	bar: number;
	/** How far into the bar, from 0 to 1. */
	progress: number;
	/** Whether the last bar has run out. */
	ended: boolean;
};

/** Where the playhead is at `now`, in a song of `total` bars lasting `duration` ms each. */
export function position(
	playhead: Playhead,
	now: number,
	duration: number,
	total: number
): Position {
	const last = Math.max(total - 1, 0);
	if (playhead.startedAt === null) {
		return { bar: Math.min(playhead.bar, last), progress: 0, ended: false };
	}
	const elapsed = Math.max(now - playhead.startedAt, 0) / duration;
	const bar = playhead.bar + Math.floor(elapsed);
	if (bar > last) return { bar: last, progress: 1, ended: true };
	return { bar, progress: elapsed % 1, ended: false };
}

/**
 * The band is on beat 1 right now: snaps the playhead to the start of the nearest bar. A band
 * does not play to a click, so this is how the drift gets corrected. Also starts a waiting
 * playhead.
 */
export function resync(playhead: Playhead, now: number, duration: number, total: number): Playhead {
	const { bar, progress } = position(playhead, now, duration, total);
	const nearest = playhead.startedAt !== null && progress >= 0.5 ? bar + 1 : bar;
	return { bar: Math.min(nearest, Math.max(total - 1, 0)), startedAt: now };
}

/** Moves the playhead to the start of a bar; a running playhead keeps running from there. */
export function jump(playhead: Playhead, bar: number, now: number): Playhead {
	return { bar, startedAt: playhead.startedAt === null ? null : now };
}

/** Changes the bar length (a new tempo) without moving the playhead. */
export function retime(
	playhead: Playhead,
	now: number,
	duration: number,
	newDuration: number,
	total: number
): Playhead {
	if (playhead.startedAt === null) return playhead;
	const { bar, progress } = position(playhead, now, duration, total);
	return { bar, startedAt: now - progress * newDuration };
}
