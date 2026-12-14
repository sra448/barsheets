<script lang="ts">
	import type { ChordSymbol } from '#lib/core/chord.js';
	import type { Bar } from '#lib/core/parse.js';
	import ChordName from './ChordName.svelte';
	import {
		barFunction,
		formatNote,
		itemChord,
		itemFunction,
		itemLabel,
		type View
	} from './view.js';

	type Props = {
		bar: Bar;
		view: View;
		/** Outlined: the bar under the text cursor. */
		selected?: boolean;
		/** Shown in the corner of the last bar of a repeated row. */
		times?: number;
		/** Keep the line for the note free even without one, so chords line up across bars. */
		noteLine?: boolean;
		/** For a '%' bar: the bar it repeats. */
		sounding?: Bar;
		/** Called with a chord when it is tapped; without it, chords are plain text. */
		onchord?: (chord: ChordSymbol) => void;
	};

	let {
		bar,
		view,
		selected = false,
		times = 1,
		noteLine = false,
		sounding,
		onchord
	}: Props = $props();

	// A bar shared by several chords has less room for each.
	const crowded = $derived(
		bar.items.length > 2 || bar.items.reduce((sum, item) => sum + item.text.length, 0) > 7
	);
</script>

<div class="bar" class:selected class:crowded>
	<div class="chords">
		{#if bar.same}
			<span class={barFunction(sounding, view)}>%</span>
		{:else}
			{#each bar.items as item, i (i)}
				{@const chord = onchord && itemChord(item, view)}
				{@const look = [itemFunction(item, view), { unknown: !item.chord }]}
				{#if chord}
					<button
						class={look}
						type="button"
						title="Show the notes of this chord"
						onclick={() => onchord?.(chord)}
					>
						<ChordName label={itemLabel(item, view)} numbers={view.numbers} />
					</button>
				{:else}
					<span class={look}>
						<ChordName label={itemLabel(item, view)} numbers={view.numbers && !!item.chord} />
					</span>
				{/if}
			{/each}
		{/if}
	</div>
	{#if bar.note}
		<div class="note">{formatNote(bar.note)}</div>
	{:else if noteLine}
		<div class="note" aria-hidden="true">&nbsp;</div>
	{/if}
	{#if times > 1}
		<div class="times">×{times}</div>
	{/if}
</div>

<style>
	.bar {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 1px;
		min-width: 0;
		height: var(--bar-height, 68px);
		padding: 0 var(--bar-pad, 12px);
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
	}

	.bar.selected {
		border-color: var(--select);
		outline: 2px solid var(--select);
		outline-offset: -2px;
		background: var(--strip);
	}

	.chords {
		display: flex;
		justify-content: space-between;
		gap: 6px;
		font-family: var(--font-display);
		/* --squeeze is set by fitChart on bars whose chords are too wide for them. */
		font-size: calc(var(--chord-size, 24px) * var(--squeeze, 1));
		font-weight: 600;
		line-height: 1.15;
	}

	.crowded .chords {
		font-size: calc(var(--chord-size, 24px) * 0.8 * var(--squeeze, 1));
		letter-spacing: -0.02em;
	}

	button {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.unknown {
		text-decoration: underline wavy var(--danger);
		text-decoration-thickness: 1.5px;
	}

	/* A chord's function in the key, as a bold line in the function's colour that the letters stand in. */
	.tonic,
	.subdominant,
	.dominant {
		text-decoration: underline var(--function);
		text-decoration-thickness: 0.34em;
		text-underline-offset: -0.2em;
		text-decoration-skip-ink: none;
	}

	/* A chord from outside the key that still does one of the three jobs: a paler, thinner line. */
	.outside {
		text-decoration-color: color-mix(in oklch, var(--function) 55%, var(--card));
		text-decoration-thickness: 0.16em;
		text-underline-offset: -0.02em;
	}

	.note {
		overflow: hidden;
		color: var(--text-muted);
		font-size: var(--note-size, 11px);
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.times {
		position: absolute;
		top: 4px;
		right: 7px;
		color: var(--select);
		font-size: var(--note-size, 12px);
		font-weight: 600;
	}
</style>
