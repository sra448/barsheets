<script lang="ts">
	import type { Song } from '#lib/core/parse.js';
	import { sectionKind } from '#lib/core/sections.js';

	type Props = {
		song: Song;
		/** The song's facts (key, tempo, …), shown at the far end of the strip. */
		facts?: string;
	};

	let { song, facts }: Props = $props();

	const steps = $derived(
		song.flow.flatMap((id) => song.sections.find((section) => section.id === id) ?? [])
	);
</script>

<div class="flow">
	{#if steps.length > 0}
		<div class="label">Flow</div>
		<ol>
			{#each steps as section, i (i)}
				<li class="kind-{sectionKind(section)}" title={section.name}>{section.id}</li>
			{/each}
		</ol>
	{/if}
	{#if facts}
		<div class="facts">{facts}</div>
	{/if}
</div>

<style>
	.flow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
		min-height: 56px;
		padding: 10px 16px;
		border-radius: 10px;
		background: var(--strip);
	}

	.label {
		font-size: 14px;
	}

	.facts {
		margin-left: auto;
		color: var(--text-muted);
		font-size: 18px;
		font-weight: 500;
		white-space: nowrap;
	}

	ol {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 38px;
		height: 36px;
		padding: 0 8px;
		border-radius: 8px;
		background: var(--section);
		box-shadow: inset 0 0 0 1.5px var(--section-edge);
		color: var(--on-section);
		font-family: var(--font-display);
		font-size: 18px;
		font-weight: 600;
	}
</style>
