import type { Problem } from './parse.js';

// SYNTAX COLOURING

export type TokenKind = 'plain' | 'name' | 'section' | 'cue' | 'note';

/** A run of text of one kind. `problem` marks the stretch a problem points at. */
export type Token = {
	text: string;
	kind: TokenKind;
	problem: boolean;
};

export type HighlightedLine = {
	tokens: Token[];
	/** Whether any problem was found on the line. */
	problem: boolean;
};

const NAMES = /(^|\s{2,})([A-Za-z][\w-]*:)/gu;
const NOTES = /["“][^"”|]*["”]?/gu;

/**
 * Splits the text into lines of coloured runs for the editor: header names, section lines, lyric
 * cues and notes. Works line by line with the same loose rules as the parser, so half-typed
 * text is coloured too.
 */
export function highlight(text: string, problems: Problem[] = []): HighlightedLine[] {
	let inHeader = true;

	return text.split('\n').map((line, index) => {
		const kinds = new Array<TokenKind>(line.length).fill('plain');
		const paint = (from: number, to: number, kind: TokenKind) => kinds.fill(kind, from, to);
		const trimmed = line.trimStart();

		if (trimmed.startsWith('[')) {
			inHeader = false;
			const cue = line.indexOf('>');
			paint(0, cue === -1 ? line.length : cue, 'section');
			if (cue !== -1) paint(cue, line.length, 'cue');
		} else if (trimmed.startsWith('|')) {
			inHeader = false;
			for (const note of line.matchAll(NOTES)) {
				paint(note.index, note.index + note[0].length, 'note');
			}
		} else if (inHeader) {
			for (const name of line.matchAll(NAMES)) {
				const from = name.index + name[1].length;
				paint(from, from + name[2].length, 'name');
			}
		}

		const here = problems.filter((problem) => problem.line === index + 1);
		const marked = new Array<boolean>(line.length).fill(false);
		for (const { from, to } of here) {
			if (from !== undefined && to !== undefined) marked.fill(true, from, to);
		}

		const tokens: Token[] = [];
		for (let column = 0; column < line.length; column++) {
			const last = tokens.at(-1);
			if (last && last.kind === kinds[column] && last.problem === marked[column]) {
				last.text += line[column];
			} else {
				tokens.push({ text: line[column], kind: kinds[column], problem: marked[column] });
			}
		}
		return { tokens, problem: here.length > 0 };
	});
}
