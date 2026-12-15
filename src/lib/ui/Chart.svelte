<script lang="ts">
	import type { ChordSymbol } from '#lib/core/chord.js';
	import type { Bar, Song } from '#lib/core/parse.js';
	import BarCell from './BarCell.svelte';
	import SectionHead from './SectionHead.svelte';
	import { repeatedBars, type View } from './view.js';

	type Props = {
		song: Song;
		view: View;
		/** The bar to outline, if any. */
		selected?: Bar;
		/** How many columns of sections to lay out when there is room. */
		columns?: 1 | 2;
		/** Called with a chord when it is tapped. */
		onchord?: (chord: ChordSymbol) => void;
	};

	let { song, view, selected, columns = 2, onchord }: Props = $props();

	// In a song with notes, every bar keeps a line for one, so the chords sit at the same height.
	const sounding = $derived(repeatedBars(song));

	const noteLine = $derived(
		song.sections.some((section) => section.rows.some((row) => row.bars.some((bar) => bar.note)))
	);
</script>

<!-- Each section once, as written; the flow says how often and in which order. -->
<div class="chart" class:two={columns === 2}>
	{#each song.sections as section (section)}
		<section>
			<SectionHead {section} />
			{#if section.rows.length > 0}
				<div class="bars">
					{#each section.rows as row (row)}
						{#each row.bars as bar, i (bar)}
							<!-- A row always starts a new line, however long the row before it was. -->
							<div class="cell" style:grid-column-start={i === 0 ? 1 : undefined}>
								<BarCell
									{bar}
									{view}
									{noteLine}
									{onchord}
									sounding={sounding.get(bar)}
									selected={bar === selected}
									times={i === row.bars.length - 1 ? row.times : 1}
								/>
							</div>
						{/each}
					{/each}
				</div>
			{/if}
		</section>
	{/each}
</div>

<style>
	.chart {
		column-gap: 28px;
	}

	@media (min-width: 900px) {
		.chart.two {
			columns: 2;
		}
	}

	/* A printed sheet is wide, whatever the screen it is printed from. */
	:global(:root.printing) .chart.two {
		columns: 2;
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		margin-bottom: var(--section-gap, 18px);
		break-inside: avoid;
	}

	.bars {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--gap);
	}

	.cell {
		min-width: 0;
	}
</style>
