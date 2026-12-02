<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { formatKey, transposeKey } from '#lib/core/key.js';
	import { parse } from '#lib/core/parse.js';
	import { buildTimeline } from '#lib/core/timeline.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { songStore } from '#lib/songs.svelte.js';
	import Chart from '#lib/ui/Chart.svelte';
	import FlowPills from '#lib/ui/FlowPills.svelte';
	import Missing from '#lib/ui/Missing.svelte';
	import type { View } from '#lib/ui/view.js';

	const id = $derived(page.params.id ?? '');
	const stored = $derived(songStore.get(id));
	const song = $derived(stored ? parse(stored.text) : undefined);

	const shown = $derived(
		song?.key && stored ? transposeKey(song.key, stored.transpose) : undefined
	);
	const view = $derived<View>({ written: song?.key, shown, numbers: prefs.numbers });
	const bars = $derived(song ? buildTimeline(song).bars.length : 0);

	const facts = $derived(
		[
			shown && `Key ${formatKey(shown)}`,
			song?.tempo && `${song.tempo} bpm`,
			song && `${song.time.beats}/${song.time.unit}`,
			`${bars} ${bars === 1 ? 'bar' : 'bars'}`
		]
			.filter(Boolean)
			.join(' · ')
	);

	// Transposing wraps around: seven semitones up is shown as five down.
	function transpose(by: number) {
		if (!stored) return;
		const semitones = by === 0 ? 0 : ((((stored.transpose + by + 5) % 12) + 12) % 12) - 5;
		songStore.update(id, { transpose: semitones });
	}

	// The whole song on one screen: when it does not fit, the bars shrink before anything scrolls.
	const SCALES = [1, 0.92, 0.84, 0.76, 0.68, 0.6];
	let sheet = $state<HTMLElement>();
	let width = $state(0);
	let height = $state(0);

	$effect(() => {
		if (!sheet) return;
		void [song, view, width, height]; // fit again whenever any of these change
		for (const scale of SCALES) {
			sheet.style.setProperty('--scale', String(scale));
			if (sheet.scrollHeight <= sheet.clientHeight) break;
		}
	});
</script>

<svelte:head>
	<title>{song?.title ?? 'Barsheets'}</title>
</svelte:head>

{#if stored && song}
	<div class="screen">
		<header class="topbar">
			<div class="titles">
				<h1>{song.title ?? 'Untitled'}</h1>
				<div class="subtitle">
					<a href={resolve('/')}>Songs</a> · {facts}
				</div>
			</div>
			<div class="actions">
				{#if shown}
					<div class="transpose">
						<button
							class="btn square"
							type="button"
							aria-label="Transpose down"
							onclick={() => transpose(-1)}
						>
							−
						</button>
						<button
							class="key"
							type="button"
							title={stored.transpose === 0 ? 'The written key' : 'Back to the written key'}
							disabled={stored.transpose === 0}
							onclick={() => transpose(0)}
						>
							{formatKey(shown)}
						</button>
						<button
							class="btn square"
							type="button"
							aria-label="Transpose up"
							onclick={() => transpose(1)}
						>
							+
						</button>
					</div>
					<button
						class="btn"
						class:on={prefs.numbers}
						type="button"
						aria-pressed={prefs.numbers}
						onclick={() => (prefs.numbers = !prefs.numbers)}
					>
						1 4 5 numbers
					</button>
				{/if}
				<a class="btn" href={resolve('/song/[id]/edit', { id })}>Edit</a>
				<a class="btn primary" href={resolve('/song/[id]/play', { id })}>Play</a>
			</div>
		</header>

		{#if song.flow.length > 0}
			<FlowPills {song} />
		{/if}

		<main bind:this={sheet} bind:clientWidth={width} bind:clientHeight={height}>
			{#if song.sections.length > 0}
				<Chart {song} {view} />
			{:else}
				<p class="empty">
					This song has no bars yet.
					<a href={resolve('/song/[id]/edit', { id })}>Edit it</a> to add some.
				</p>
			{/if}
		</main>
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

	.transpose {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-right: 12px;
	}

	.key {
		min-width: 44px;
		height: 44px;
		padding: 0;
		border: none;
		background: none;
		color: var(--text);
		font: 600 18px var(--font-display);
		cursor: pointer;
	}

	.key:disabled {
		cursor: default;
	}

	main {
		--scale: 1;
		--bar-height: calc(68px * var(--scale));
		--chord-size: calc(24px * var(--scale));
		--section-gap: calc(18px * var(--scale));
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}

	.empty {
		color: var(--text-muted);
	}
</style>
