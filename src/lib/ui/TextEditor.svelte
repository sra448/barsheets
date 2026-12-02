<script lang="ts">
	import { highlight } from '#lib/core/highlight.js';
	import { lineAndColumn, type Problem } from '#lib/core/parse.js';

	type Props = {
		value: string;
		problems?: Problem[];
		/** Where the text cursor is, as an offset into the text. */
		cursor?: number;
	};

	let { value = $bindable(), problems = [], cursor = $bindable(0) }: Props = $props();

	let textarea = $state<HTMLTextAreaElement>();

	const lines = $derived(highlight(value, problems));
	const currentLine = $derived(lineAndColumn(value, cursor).line);

	function readCursor() {
		if (textarea) cursor = textarea.selectionStart;
	}

	// The browser reports cursor moves on the document, not on the textarea.
	$effect(() => {
		const onSelectionChange = () => {
			if (document.activeElement === textarea) readCursor();
		};
		document.addEventListener('selectionchange', onSelectionChange);
		return () => document.removeEventListener('selectionchange', onSelectionChange);
	});

	/** Puts the text cursor at the start of a line (1-based) and brings it into view. */
	export function goToLine(line: number) {
		if (!textarea) return;
		const offset =
			value
				.split('\n')
				.slice(0, line - 1)
				.join('\n').length + (line > 1 ? 1 : 0);
		textarea.focus();
		textarea.setSelectionRange(offset, offset);
		readCursor();
	}
</script>

<!-- A plain textarea does the editing. Its own text is invisible; the coloured copy underneath
     is what shows, and both are laid out with the same font so they line up. -->
<div class="editor">
	<div class="gutter" aria-hidden="true">
		{#each lines as line, i (i)}
			<div class="no" class:current={i + 1 === currentLine} class:problem={line.problem}>
				{i + 1}
			</div>
		{/each}
	</div>
	<div class="code">
		<div class="paint" aria-hidden="true">
			{#each lines as line, i (i)}
				<div class="ln" class:current={i + 1 === currentLine}>
					{#each line.tokens as token, j (j)}<span class={token.kind} class:marked={token.problem}>
							{token.text}
						</span>{/each}
				</div>
			{/each}
		</div>
		<textarea
			bind:this={textarea}
			bind:value
			aria-label="Song text"
			spellcheck="false"
			autocapitalize="off"
			autocomplete="off"
			wrap="off"
			oninput={readCursor}
			onfocus={readCursor}></textarea>
	</div>
</div>

<style>
	.editor {
		display: flex;
		flex: 1;
		min-height: 0;
		padding: 16px 12px;
		overflow: auto;
		font-family: var(--font-mono);
		font-size: 13.5px;
		line-height: 24px;
	}

	.gutter {
		position: sticky;
		left: 0;
		z-index: 1;
		flex-shrink: 0;
		width: 34px;
		padding-right: 14px;
		box-sizing: content-box;
		background: var(--page);
		color: var(--text-faint);
		text-align: right;
		user-select: none;
	}

	.no {
		height: 24px;
	}

	.no.current {
		color: var(--text);
	}

	.no.problem {
		color: var(--danger);
	}

	.code {
		display: grid;
		flex: 1;
		align-content: start;
		min-width: max-content;
	}

	.paint,
	textarea {
		grid-area: 1 / 1;
		margin: 0;
		padding: 0;
		border: 0;
		font: inherit;
		letter-spacing: 0;
		white-space: pre;
		tab-size: 4;
	}

	.ln {
		height: 24px;
		padding-right: 12px;
		border-radius: 4px;
	}

	.ln.current {
		background: var(--surface);
	}

	textarea {
		width: 100%;
		height: 100%;
		overflow: hidden;
		outline: none;
		background: transparent;
		color: transparent;
		caret-color: var(--sea-green);
		resize: none;
	}

	textarea::selection {
		background: oklch(from var(--sea-green) l c h / 0.35);
	}

	.name {
		color: var(--sea-green);
	}

	.section {
		color: var(--amber-glow);
		font-weight: 600;
	}

	.cue {
		color: var(--text-faint);
		font-style: italic;
	}

	.note {
		color: var(--honey-bronze);
	}

	.marked {
		text-decoration: underline wavy var(--danger);
	}
</style>
