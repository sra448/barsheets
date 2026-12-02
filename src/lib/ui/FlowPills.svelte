<script lang="ts">
	import type { Song } from '#lib/core/parse.js';
	import { sectionKind } from '#lib/core/sections.js';

	let { song }: { song: Song } = $props();

	const steps = $derived(
		song.flow.flatMap((id) => song.sections.find((section) => section.id === id) ?? [])
	);
</script>

<div class="flow">
	<div class="label">Flow</div>
	<ol>
		{#each steps as section, i (i)}
			<li class="kind-{sectionKind(song, section)}" title={section.name}>{section.id}</li>
		{/each}
	</ol>
</div>

<style>
	.flow {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		padding: 8px 14px;
		border-radius: 10px;
		background: var(--strip);
	}

	ol {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 30px;
		height: 28px;
		padding: 0 6px;
		border-radius: 6px;
		background: var(--section);
		color: var(--on-section);
		font-family: var(--font-display);
		font-size: 14px;
		font-weight: 600;
	}
</style>
