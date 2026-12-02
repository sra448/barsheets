import { type ChordSymbol, parseChord } from './chord.js';
import { type Key, parseKey } from './key.js';

// THE SONG MODEL

/** Something the parser could not make sense of. Lines are 1-based, columns 0-based. */
export type Problem = {
	line: number;
	message: string;
	/** The stretch of the line the problem is about, if it is narrower than the whole line. */
	from?: number;
	to?: number;
};

/** One thing written in a bar: a chord, or text that was meant to be one. */
export type BarItem = {
	text: string;
	chord?: ChordSymbol;
};

export type Bar = {
	/** The chords sharing the bar evenly. Empty for a rest, and for a `%` bar. */
	items: BarItem[];
	/** Written as `%`: play the previous bar again. */
	same: boolean;
	note?: string;
	/** Where the bar sits in the text: its line, and the columns between its two bar lines. */
	line: number;
	from: number;
	to: number;
};

export type Row = {
	line: number;
	bars: Bar[];
	/** How many times the row is played (`x2`). */
	times: number;
};

export type Section = {
	id: string;
	name: string;
	cue?: string;
	line: number;
	rows: Row[];
};

export type TimeSignature = {
	beats: number;
	unit: number;
};

export type Song = {
	title?: string;
	key?: Key;
	tempo?: number;
	time: TimeSignature;
	/** Section ids in playing order. Only ids that exist; the default is every section once. */
	flow: string[];
	/** Every header as written, including names this version does not know. */
	headers: Record<string, string>;
	sections: Section[];
	problems: Problem[];
};

// PARSING

const SECTION = /^\[([^\]]*)\]\s*([^>]*?)\s*(?:>\s*(.*))?$/u;
const HEADER = /^([A-Za-z][\w-]*):\s*(.*)$/u;
const TIMES = /^[x×]\s*(\d+)$/iu;
const BAR_TOKEN = /["“]([^"”]*)["”]?|(\S+)/gu;

/**
 * Reads a song from text. Never throws: whatever could be read is returned, along with a list
 * of problems for the editor to show.
 */
export function parse(text: string): Song {
	const song: Song = {
		time: { beats: 4, unit: 4 },
		flow: [],
		headers: {},
		sections: [],
		problems: []
	};
	const problem = (line: number, message: string, from?: number, to?: number) =>
		song.problems.push({ line, message, ...(from === undefined ? {} : { from, to }) });

	const headerLines: Record<string, number> = {};
	let section: Section | undefined;

	text.split(/\r?\n/).forEach((raw, index) => {
		const line = index + 1;
		const trimmed = raw.trim();
		if (trimmed === '') return;

		const heading = SECTION.exec(trimmed);
		if (heading) {
			const id = heading[1].trim();
			if (id === '') problem(line, 'This section needs an id between the brackets');
			else if (song.sections.some((other) => other.id === id)) {
				problem(line, `There is already a section [${id}]`);
			}
			section = { id, name: heading[2] || id, line, rows: [] };
			if (heading[3]) section.cue = heading[3].trim();
			song.sections.push(section);
			return;
		}

		if (trimmed.startsWith('|')) {
			if (!section) {
				problem(line, 'These bars need a section line above them, like [V] Verse');
				section = { id: '', name: '', line, rows: [] };
				song.sections.push(section);
			}
			section.rows.push(parseRow(raw, line, problem));
			return;
		}

		if (section) {
			problem(line, 'I can’t read this line: bar rows start with |, sections with [ID]');
			return;
		}

		// Header pairs are separated by two or more spaces; a piece without a name belongs to the
		// value before it.
		let name: string | undefined;
		for (const piece of trimmed.split(/\s{2,}/)) {
			const pair = HEADER.exec(piece);
			if (pair) {
				name = pair[1].toLowerCase();
				song.headers[name] = pair[2].trim();
				headerLines[name] = line;
			} else if (name) {
				song.headers[name] += ' ' + piece;
			} else {
				problem(line, 'I can’t read this line: header lines look like “name: value”');
				break;
			}
		}
	});

	readHeaders(song, headerLines, problem);
	checkRowLengths(song, problem);
	song.problems.sort((a, b) => a.line - b.line);
	return song;
}

type Report = (line: number, message: string, from?: number, to?: number) => void;

function parseRow(raw: string, line: number, problem: Report): Row {
	const row: Row = { line, bars: [], times: 1 };

	const lines: number[] = [];
	for (let column = 0; column < raw.length; column++) if (raw[column] === '|') lines.push(column);

	lines.forEach((from, i) => {
		const last = i === lines.length - 1;
		const to = last ? raw.length : lines[i + 1];
		const content = raw.slice(from + 1, to);

		if (last) {
			// After the closing bar line: nothing, a repeat mark, or a bar still being typed.
			const times = TIMES.exec(content.trim());
			if (times) row.times = Math.max(1, Number(times[1]));
			if (times || content.trim() === '') return;
		}
		row.bars.push(parseBar(content, line, from + 1, to, problem));
	});

	return row;
}

function parseBar(content: string, line: number, from: number, to: number, problem: Report): Bar {
	const bar: Bar = { items: [], same: false, line, from, to };
	const notes: string[] = [];

	for (const token of content.matchAll(BAR_TOKEN)) {
		const [, note, word] = token;
		if (note !== undefined) {
			if (note.trim()) notes.push(note.trim());
		} else if (word === '%') {
			bar.same = true;
		} else {
			const chord = parseChord(word);
			bar.items.push({ text: word, ...(chord ? { chord } : {}) });
			if (!chord) {
				const start = from + token.index;
				problem(line, `“${word}” is not a chord I know`, start, start + word.length);
			}
		}
	}

	if (bar.same && bar.items.length > 0) {
		problem(line, '% stands for a whole bar, so it can’t share one with chords', from, to);
		bar.same = false;
	}
	if (notes.length > 0) bar.note = notes.join(' · ');
	return bar;
}

function readHeaders(song: Song, lines: Record<string, number>, problem: Report) {
	const { title, key, tempo, time, flow } = song.headers;

	if (title) song.title = title;
	else problem(lines.title ?? 1, 'The song needs a title, like “title: Example Song”');

	if (key) {
		song.key = parseKey(key);
		if (!song.key) problem(lines.key, `“${key}” is not a key I know`);
	} else {
		problem(lines.key ?? 1, 'The song needs a key, like “key: Am”');
	}

	if (tempo !== undefined) {
		const bpm = Number(tempo);
		if (Number.isFinite(bpm) && bpm >= 20 && bpm <= 400) song.tempo = bpm;
		else problem(lines.tempo, `“${tempo}” is not a tempo: use beats per minute, like 92`);
	}

	if (time !== undefined) {
		const match = /^(\d+)\s*\/\s*(\d+)$/.exec(time);
		const beats = Number(match?.[1]);
		const unit = Number(match?.[2]);
		if (match && beats >= 1 && beats <= 32 && unit >= 1) song.time = { beats, unit };
		else problem(lines.time, `“${time}” is not a time signature: write it like 4/4`);
	}

	if (flow !== undefined) {
		for (const id of flow.split(/\s+/).filter(Boolean)) {
			if (song.sections.some((section) => section.id === id)) song.flow.push(id);
			else problem(lines.flow, `The flow names “${id}”, but there is no section [${id}]`);
		}
	}
	if (song.flow.length === 0) song.flow = song.sections.map((section) => section.id);
}

/** Reports the rows that are longer or shorter than the usual row of their section. */
function checkRowLengths(song: Song, problem: Report) {
	for (const section of song.sections) {
		const counts = section.rows.map((row) => row.bars.length);
		const usual = counts.reduce(
			(best, count) =>
				counts.filter((c) => c === count).length > counts.filter((c) => c === best).length
					? count
					: best,
			counts[0]
		);
		for (const row of section.rows) {
			const count = row.bars.length;
			if (count === usual) continue;
			const bars = count === 1 ? '1 bar' : `${count} bars`;
			problem(row.line, `${bars} in this row, the others have ${usual}`);
		}
	}
}

// LOOKING THINGS UP

/** Every bar of the song as written, in file order. */
export function writtenBars(song: Song): Bar[] {
	return song.sections.flatMap((section) => section.rows.flatMap((row) => row.bars));
}

/** Converts an offset into the text (a cursor position) to a 1-based line and 0-based column. */
export function lineAndColumn(text: string, offset: number): { line: number; column: number } {
	const before = text.slice(0, offset);
	const lineStart = before.lastIndexOf('\n') + 1;
	return { line: before.split('\n').length, column: offset - lineStart };
}

/** The bar a text position falls in, so the preview can outline the bar being edited. */
export function barAt(song: Song, line: number, column: number): Bar | undefined {
	return writtenBars(song).find(
		(bar) => bar.line === line && column >= bar.from && column <= bar.to
	);
}

/**
 * The problems grouped by line, each line's messages joined into one sentence, in line order —
 * the form the editor's problem strip shows.
 */
export function problemsByLine(problems: Problem[]): { line: number; message: string }[] {
	const byLine = new Map<number, string[]>();
	for (const { line, message } of problems) {
		byLine.set(line, [...(byLine.get(line) ?? []), message]);
	}
	return [...byLine].map(([line, messages]) => ({ line, message: messages.join(', and ') }));
}
