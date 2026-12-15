<script lang="ts">
	import type { Section } from '#lib/core/parse.js';
	import { sectionKind } from '#lib/core/sections.js';

	type Props = {
		section: Section;
	};

	let { section }: Props = $props();

	// A cue is the start of the lyrics unless it says something else ("instrumental").
	const cue = $derived(
		section.cue && /\s/.test(section.cue) ? `“${section.cue}”` : (section.cue ?? '')
	);
</script>

<div class="head">
	<div class="badge kind-{sectionKind(section)}">{section.id}</div>
	<div class="name">{section.name}</div>
	{#if cue}
		<div class="cue">{cue}</div>
	{/if}
</div>

<style>
	.head {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		min-height: 24px;
	}

	.badge {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		min-width: var(--badge-size, 24px);
		height: var(--badge-size, 24px);
		padding: 0 5px;
		border-radius: 6px;
		background: var(--section);
		box-shadow: inset 0 0 0 1.5px var(--section-edge);
		color: var(--on-section);
		font-family: var(--font-display);
		font-size: calc(var(--badge-size, 24px) * 0.55);
		font-weight: 700;
	}

	.name {
		font-size: var(--name-size, 15px);
		font-weight: 600;
		white-space: nowrap;
	}

	.cue {
		overflow: hidden;
		color: var(--text-muted);
		font-size: var(--cue-size, 13px);
		font-style: italic;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
