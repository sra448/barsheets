<script lang="ts">
	import { stepFunction } from '#lib/core/function.js';
	import { formatKey, type Key, keyScale } from '#lib/core/key.js';
	import { format } from '#lib/theory/index.js';

	let { key }: { key: Key } = $props();

	const notes = $derived(keyScale(key).map(format));
</script>

<!-- The notes of the key, each under its step: what to play, and what the numbers stand for.
     A step carries the line of the chord the key builds on it. -->
<div class="scale">
	<div class="label">{formatKey({ ...key, minor: false })} {key.minor ? 'minor' : 'major'}</div>
	<ol>
		{#each notes as note, i (i)}
			<li><span class={['step', stepFunction(i + 1, key)]}>{i + 1}</span>{note}</li>
		{/each}
	</ol>
	<!-- What the lines under the chords mean. -->
	<ul>
		<li class="tonic">home</li>
		<li class="subdominant">away</li>
		<li class="dominant">tension</li>
		<li class="outside">thin: from outside the key</li>
	</ul>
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
		gap: 3px;
		font: 600 23px var(--font-display);
	}

	/* The same highlighter stroke as under the chords, a little wider than the digit. */
	.step {
		padding: 0 5px;
		background: linear-gradient(transparent 52%, var(--function) 52% 92%, transparent 92%);
		color: var(--text);
		font: 600 20px var(--font-ui);
	}
</style>
