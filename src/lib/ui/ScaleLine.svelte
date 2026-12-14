<script lang="ts">
	import { formatKey, type Key, keyScale } from '#lib/core/key.js';
	import { format } from '#lib/theory/index.js';

	let { key, functions = false }: { key: Key; functions?: boolean } = $props();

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
	{#if functions}
		<!-- What the lines under the chords mean. -->
		<ul>
			<li class="tonic">home</li>
			<li class="subdominant">away</li>
			<li class="dominant">tension</li>
			<li class="outside">thin: from outside the key</li>
		</ul>
	{/if}
</div>

<style>
	.scale {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6px 18px;
		padding: 0 14px;
		color: var(--text-muted);
	}

	.label {
		font-size: 14px;
	}

	ol {
		display: flex;
		gap: clamp(10px, 2.2vw, 24px);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ul {
		display: flex;
		gap: 16px;
		margin: 0 0 0 auto;
		padding: 0;
		list-style: none;
		font-size: 17px;
	}

	ul li {
		text-decoration: underline var(--function);
		text-decoration-thickness: 7px;
		text-underline-offset: -3px;
		text-decoration-skip-ink: none;
	}

	ul li.outside {
		color: var(--text-muted);
		text-decoration: none;
	}

	ol li {
		display: flex;
		align-items: baseline;
		gap: 5px;
		font: 600 23px var(--font-display);
	}

	.step {
		font: 500 15px var(--font-ui);
		opacity: 0.75;
	}
</style>
