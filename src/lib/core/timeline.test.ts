import { describe, expect, it } from 'vitest';
import { EXAMPLE_SONG } from './example.js';
import { parse } from './parse.js';
import {
	barDuration,
	buildTimeline,
	jump,
	type Playhead,
	position,
	resync,
	retime
} from './timeline.js';

describe('buildTimeline', () => {
	const timeline = buildTimeline(parse(EXAMPLE_SONG));

	it('follows the flow', () => {
		expect(timeline.steps.map((step) => step.section.id).join(' ')).toBe('I V V P C V P C B C C O');
		expect(timeline.steps.map((step) => step.length)).toEqual([
			4, 8, 8, 4, 8, 8, 4, 8, 12, 8, 8, 4
		]);
		expect(timeline.bars).toHaveLength(84);
	});

	it('numbers the passes through a section', () => {
		const choruses = timeline.steps.filter((step) => step.section.id === 'C');
		expect(choruses.map((step) => step.occurrence)).toEqual([1, 2, 3, 4]);
		expect(choruses[0].occurrences).toBe(4);
		expect(timeline.steps[0]).toMatchObject({ occurrence: 1, occurrences: 1, first: 0 });
		expect(timeline.steps[2].first).toBe(12);
	});

	it('writes out row repeats', () => {
		const bridge = timeline.steps[8];
		const chords = timeline.bars
			.slice(bridge.first, bridge.first + bridge.length)
			.map(({ sounding }) => sounding.items.map((item) => item.text).join(' '));
		expect(chords.join(' | ')).toBe(
			'Fmaj7 | Fmaj7 | Em7 | Em7 | Dm7 | Dm7 | Esus4 | E7 | Dm7 | Dm7 | Esus4 | E7'
		);
	});

	it('keeps the written bar next to what sounds', () => {
		const second = timeline.bars[1];
		expect(second.bar.same).toBe(true);
		expect(second.sounding.items[0].text).toBe('Am');
		expect(second).toMatchObject({ step: 0, index: 1 });
	});

	it('skips sections without bars', () => {
		const song = parse('title: T\nkey: C\nflow: A B A\n[A] One\n| C |\n[B] Empty');
		expect(buildTimeline(song).steps.map((step) => step.section.id)).toEqual(['A', 'A']);
	});
});

describe('the playhead', () => {
	const bar = barDuration(4, 120); // 2000 ms
	const running: Playhead = { bar: 2, startedAt: 10_000 };

	it('knows how long a bar lasts', () => {
		expect(bar).toBe(2000);
		expect(barDuration(3, 90)).toBe(2000);
		expect(barDuration(4, undefined)).toBe(Infinity);
	});

	it('waits until started', () => {
		expect(position({ bar: 3, startedAt: null }, 99_999, bar, 10)).toEqual({
			bar: 3,
			progress: 0,
			ended: false
		});
	});

	it('advances bar by bar', () => {
		expect(position(running, 10_000, bar, 10)).toMatchObject({ bar: 2, progress: 0 });
		expect(position(running, 11_000, bar, 10)).toMatchObject({ bar: 2, progress: 0.5 });
		expect(position(running, 14_500, bar, 10)).toMatchObject({ bar: 4, progress: 0.25 });
	});

	it('stops on the last bar', () => {
		expect(position(running, 60_000, bar, 10)).toEqual({ bar: 9, progress: 1, ended: true });
	});

	it('stays put without a tempo', () => {
		expect(position(running, 60_000, Infinity, 10)).toMatchObject({ bar: 2, progress: 0 });
	});

	it('resyncs to beat 1 of the nearest bar', () => {
		// The band is a little behind the playhead: stay on this bar.
		expect(resync(running, 10_600, bar, 10)).toEqual({ bar: 2, startedAt: 10_600 });
		// The band is ahead: it has reached the next bar already.
		expect(resync(running, 11_400, bar, 10)).toEqual({ bar: 3, startedAt: 11_400 });
		expect(resync({ bar: 9, startedAt: 0 }, 1_900, bar, 10)).toEqual({ bar: 9, startedAt: 1_900 });
	});

	it('starts a waiting playhead on resync', () => {
		expect(resync({ bar: 4, startedAt: null }, 500, bar, 10)).toEqual({ bar: 4, startedAt: 500 });
	});

	it('jumps without changing whether it runs', () => {
		expect(jump(running, 7, 20_000)).toEqual({ bar: 7, startedAt: 20_000 });
		expect(jump({ bar: 0, startedAt: null }, 7, 20_000)).toEqual({ bar: 7, startedAt: null });
	});

	it('keeps its place when the tempo changes', () => {
		const slower = retime(running, 11_000, bar, 4000, 10);
		expect(position(slower, 11_000, 4000, 10)).toMatchObject({ bar: 2, progress: 0.5 });
		expect(position(slower, 13_000, 4000, 10)).toMatchObject({ bar: 3, progress: 0 });
	});
});
