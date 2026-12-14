<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { NEW_SONG } from '#lib/core/example.js';
	import { fileName } from '#lib/core/files.js';
	import { barAt, lineAndColumn, parse, problemsByLine } from '#lib/core/parse.js';
	import { download, songStore } from '#lib/songs.svelte.js';
	import Chart from '#lib/ui/Chart.svelte';
	import Missing from '#lib/ui/Missing.svelte';
	import TextEditor from '#lib/ui/TextEditor.svelte';
	import type { View } from '#lib/ui/view.js';

	const id = $derived(page.params.id ?? '');
	const stored = $derived(songStore.get(id));
	const song = $derived(stored ? parse(stored.text) : undefined);

	// The preview shows the chart as written: no transposing, no numbers.
	const view = $derived<View>({ written: song?.key, shown: song?.key, numbers: false });

	let editor = $state<{ goToLine: (line: number) => void }>();
	let preview = $state<HTMLElement>();
	let cursor = $state(0);
	let notice = $state('');

	const selected = $derived.by(() => {
		if (!stored || !song) return undefined;
		const { line, column } = lineAndColumn(stored.text, cursor);
		return barAt(song, line, column);
	});

	const problems = $derived(song ? problemsByLine(song.problems) : []);

	// Saving is automatic: every change goes straight to storage.
	const getText = () => stored?.text ?? '';
	const setText = (text: string) => songStore.update(id, { text });

	// Keep the bar being edited in sight.
	$effect(() => {
		void selected;
		preview?.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
	});

	async function paste() {
		if (!stored) return;
		let text: string;
		try {
			text = await navigator.clipboard.readText();
		} catch {
			notice = 'The browser did not allow reading the clipboard. Paste into the text instead.';
			return;
		}
		if (text.trim() === '') {
			notice = 'The clipboard has no text in it.';
			return;
		}
		const untouched = stored.text.trim() === '' || stored.text === NEW_SONG;
		if (!untouched && !confirm('Replace the whole text of this song with the clipboard?')) return;
		notice = '';
		setText(text.replace(/\r\n/g, '\n'));
		cursor = 0;
	}
</script>

<svelte:head>
	<title>Editing {song?.title ?? 'a song'}</title>
</svelte:head>

{#if stored && song}
	<div class="screen">
		<header class="topbar">
			<div class="titles">
				<h1>{song.title ?? 'Untitled'}</h1>
				<div class="subtitle">{notice || 'Editing · every change is saved in this browser'}</div>
			</div>
			<div class="actions">
				<button class="btn" type="button" onclick={paste}>Paste chart</button>
				<button class="btn" type="button" onclick={() => download(fileName(song), stored.text)}>
					Export .txt
				</button>
				<a class="btn primary" href={resolve('/song/[id]', { id })}>Done</a>
			</div>
		</header>

		<div class="panes">
			<div class="text dark">
				<TextEditor
					bind:this={editor}
					bind:value={getText, setText}
					bind:cursor
					problems={song.problems}
				/>
				{#if problems.length > 0}
					<button
						class="problem"
						type="button"
						title="Go to this line"
						onclick={() => editor?.goToLine(problems[0].line)}
					>
						<span class="line">Line {problems[0].line}</span>
						<span>{problems[0].message}</span>
						{#if problems.length > 1}
							<span class="more">+{problems.length - 1} more</span>
						{/if}
					</button>
				{/if}
				<div class="legend">
					<span>| bar</span><span>% repeat</span><span>"note"</span><span>[X] section</span><span>
						&gt; cue
					</span><span>x2 row</span>
				</div>
			</div>

			<div class="preview">
				<div class="preview-head">
					<div class="label">Live preview</div>
					<div class="hint">The bar under your cursor is outlined</div>
				</div>
				<div class="chart" bind:this={preview}>
					<Chart {song} {view} {selected} columns={1} />
				</div>
			</div>
		</div>
	</div>
{:else}
	<Missing />
{/if}

<style>
	.screen {
		display: flex;
		flex-direction: column;
		gap: 18px;
		height: 100dvh;
		padding: var(--page-pad);
	}

	.panes {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr);
		grid-auto-rows: minmax(0, 1fr);
		gap: 24px;
		min-height: 0;
	}

	@media (min-width: 900px) {
		.panes {
			grid-template-columns: minmax(420px, 500px) minmax(0, 1fr);
		}
	}

	.text {
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
		border-radius: 12px;
		background: var(--page);
		color: var(--text);
	}

	/* In dark mode the page is as dark as the pane, so the pane sinks in to stay visible. */
	:global(:root.dark) .text {
		background: var(--surface-sunk);
	}

	.problem {
		display: flex;
		align-items: baseline;
		gap: 10px;
		padding: 12px 16px;
		border: 0;
		background: var(--surface);
		color: var(--text);
		font: 13px var(--font-ui);
		text-align: left;
		cursor: pointer;
	}

	.problem .line {
		flex-shrink: 0;
		color: var(--danger);
		font-weight: 600;
	}

	.problem .more {
		flex-shrink: 0;
		margin-left: auto;
		color: var(--text-muted);
	}

	.legend {
		display: flex;
		gap: 18px;
		padding: 10px 16px;
		overflow: hidden;
		background: var(--surface-sunk);
		color: var(--text-faint);
		font: 12px var(--font-mono);
		white-space: nowrap;
	}

	.preview {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-height: 0;
	}

	.preview-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 20px;
	}

	.hint {
		color: var(--text-muted);
		font-size: 13px;
	}

	.chart {
		--bar-height: 56px;
		--chord-size: 21px;
		--section-gap: 14px;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}
</style>
