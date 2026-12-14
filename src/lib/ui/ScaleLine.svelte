<script lang="ts">
	import { formatKey, type Key, keyScale } from '#lib/core/key.js';
	import { format } from '#lib/theory/index.js';

	let { key }: { key: Key } = $props();

	const notes = $derived(keyScale(key).map(format));
</script>

<!-- The notes of the key, each under its step: what to play, and what the numbers stand for. -->
<div class="scale">
	<div class="label">{formatKey({ ...key, minor: false })} {key.minor ? 'minor' : 'major'}</div>
	<ol>
		{#each notes as note, i (i)}
			<li><span class="step">{i + 1}</span>{note}</li>
		{/each}
	</ol>
</div>

<style>
	.scale {
		display: flex;
		align-items: baseline;
		gap: 18px;
		padding: 0 14px;
		color: var(--text-muted);
	}

	ol {
		display: flex;
		gap: clamp(10px, 2.2vw, 24px);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: baseline;
		gap: 5px;
		font: 600 20px var(--font-display);
	}

	.step {
		font: 500 13px var(--font-ui);
		opacity: 0.75;
	}
</style>
