import { describe, expect, it } from 'vitest';
import { highlight } from './highlight.js';
import { parse } from './parse.js';

const runs = (line: string, before = '') =>
	highlight(before + line)
		.at(-1)!
		.tokens.map((token) => [token.kind, token.text]);

describe('highlight', () => {
	it('colours header names', () => {
		expect(runs('key: Am  tempo: 92')).toEqual([
			['name', 'key:'],
			['plain', ' Am  '],
			['name', 'tempo:'],
			['plain', ' 92']
		]);
	});

	it('colours a section line and its cue', () => {
		expect(runs('[V] Verse > Late train')).toEqual([
			['section', '[V] Verse '],
			['cue', '> Late train']
		]);
	});

	it('colours notes in a bar row, closed or not', () => {
		expect(runs('| Am "RH riff" | F "to')).toEqual([
			['plain', '| Am '],
			['note', '"RH riff"'],
			['plain', ' | F '],
			['note', '"to']
		]);
	});

	it('stops colouring header names below the first section', () => {
		expect(runs('key: Am', '[V] Verse\n')).toEqual([['plain', 'key: Am']]);
	});

	it('marks the stretch a problem points at', () => {
		const text = 'title: T\nkey: C\n[A] One\n| C | Gx |';
		const lines = highlight(text, parse(text).problems);
		expect(lines.map((line) => line.problem)).toEqual([false, false, false, true]);
		expect(lines[3].tokens).toEqual([
			{ text: '| C | ', kind: 'plain', problem: false },
			{ text: 'Gx', kind: 'plain', problem: true },
			{ text: ' |', kind: 'plain', problem: false }
		]);
	});

	it('keeps every character', () => {
		const text = 'title: T\n\n  [V] x > y\n| C "n" | % | x2\nrubbish';
		const back = highlight(text).map((line) => line.tokens.map((token) => token.text).join(''));
		expect(back.join('\n')).toBe(text);
	});
});
