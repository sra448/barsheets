<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { ChordSymbol } from '#lib/core/chord.js';
	import { formatKey, transposeKey } from '#lib/core/key.js';
	import { parse } from '#lib/core/parse.js';
	import { buildTimeline } from '#lib/core/timeline.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { songStore } from '#lib/songs.svelte.js';
	import Chart from '#lib/ui/Chart.svelte';
	import ChordCard from '#lib/ui/ChordCard.svelte';
	import { fitChart } from '#lib/ui/fit.js';
	import FlowPills from '#lib/ui/FlowPills.svelte';
	import Missing from '#lib/ui/Missing.svelte';
	import ScaleLine from '#lib/ui/ScaleLine.svelte';
	import type { View } from '#lib/ui/view.js';

	const id = $derived(page.params.id ?? '');
	const stored = $derived(songStore.get(id));
	const song = $derived(stored ? parse(stored.text) : undefined);

	const shown = $derived(
		song?.key && stored ? transposeKey(song.key, stored.transpose) : undefined
	);
	const view = $derived<View>({
		written: song?.key,
		shown,
		numbers: prefs.numbers,
		functions: true
	});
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

	// The chord whose notes are being looked up, if any.
	let lookedUp = $state<ChordSymbol>();
	const lookUp = (chord: ChordSymbol) => (lookedUp = chord);

	// The whole song on one screen, as big as it fits.
	let sheet = $state<HTMLElement>();
	let width = $state(0);
	let height = $state(0);
	let fontsLoaded = $state(false);
	void document.fonts.ready.then(() => (fontsLoaded = true));

	$effect(() => {
		void [song, view, width, height, fontsLoaded]; // fit again whenever any of these change
		if (sheet) fitChart(sheet);
	});

	// PRINT — the song on one A4 sheet, landscape. Just before printing the page takes the size
	// of the sheet and the light colours, and the chart is fitted to that instead of the screen.
	let wasDark = false;

	function beforePrint() {
		const root = document.documentElement;
		if (root.classList.contains('printing')) return;
		wasDark = root.classList.contains('dark');
		root.classList.remove('dark');
		root.classList.add('printing');
		if (sheet) fitChart(sheet);
	}

	function afterPrint() {
		const root = document.documentElement;
		root.classList.remove('printing');
		root.classList.toggle('dark', wasDark);
		if (sheet) fitChart(sheet);
	}
</script>

<svelte:window onbeforeprint={beforePrint} onafterprint={afterPrint} />

<svelte:head>
	<title>{song?.title ?? 'Barsheets'}</title>
</svelte:head>

{#if stored && song}
	<div class="screen">
		<header class="topbar">
			<div class="lead">
				<a class="btn back" href={resolve('/')}>
					<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6" /></svg>
					Songs
				</a>
				<h1>{song.title ?? 'Untitled'}</h1>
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

		<FlowPills {song} {facts} />

		<main bind:this={sheet} bind:clientWidth={width} bind:clientHeight={height}>
			{#if song.sections.length > 0}
				<Chart {song} {view} onchord={lookUp} />
			{:else}
				<p class="empty">
					This song has no bars yet.
					<a href={resolve('/song/[id]/edit', { id })}>Edit it</a> to add some.
				</p>
			{/if}
		</main>

		{#if shown && song.sections.length > 0}
			<ScaleLine key={shown} />
		{/if}

		<ChordCard chord={lookedUp} onclose={() => (lookedUp = undefined)} />
	</div>
{:else}
	<Missing />
{/if}

<style>
	.screen {
		display: flex;
		flex-direction: column;
		gap: 14px;
		height: 100dvh;
		padding: var(--page-pad);
	}

	.lead {
		display: flex;
		align-items: center;
		gap: 16px;
		min-width: 0;
	}

	h1 {
		overflow: hidden;
		font-size: clamp(28px, 3.6vw, 40px);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.back {
		flex-shrink: 0;
		padding: 0 16px 0 12px;
		font-weight: 600;
	}

	.back svg {
		width: 9px;
		height: 14px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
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

	/* fitChart sets --scale; everything in the chart is sized from it. */
	main {
		--scale: 1;
		--bar-height: calc(60px * var(--scale));
		--bar-pad: calc(10px * var(--scale));
		--chord-size: calc(30px * var(--scale));
		--note-size: max(11px, calc(12px * var(--scale)));
		--badge-size: max(20px, calc(24px * var(--scale)));
		--name-size: max(13px, calc(15px * var(--scale)));
		--cue-size: max(12px, calc(13px * var(--scale)));
		--section-gap: calc(16px * var(--scale));
		flex: 1;
		min-height: 0;
		margin-top: 8px; /* a little more air under the flow strip */
		overflow-y: auto;
	}

	.empty {
		color: var(--text-muted);
	}

	/* On paper: the sheet inside its margins, no buttons, nothing cut off. */
	:global(:root.printing) .screen {
		width: 277mm;
		height: 188mm;
		padding: 0;
		overflow: hidden;
	}

	:global(:root.printing) :is(.back, .actions) {
		display: none;
	}

	:global(:root.printing) main {
		overflow: hidden;
	}
</style>
