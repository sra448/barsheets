<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { transposeKey } from '#lib/core/key.js';
	import { parse } from '#lib/core/parse.js';
	import {
		barDuration,
		buildTimeline,
		jump,
		type Playhead,
		position,
		resync,
		retime
	} from '#lib/core/timeline.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { songStore } from '#lib/songs.svelte.js';
	import ChordName from '#lib/ui/ChordName.svelte';
	import Missing from '#lib/ui/Missing.svelte';
	import SectionHead from '#lib/ui/SectionHead.svelte';
	import { formatNote, itemLabel, type View } from '#lib/ui/view.js';

	const id = $derived(page.params.id ?? '');
	const stored = $derived(songStore.get(id));
	const song = $derived(stored ? parse(stored.text) : undefined);
	const timeline = $derived(song ? buildTimeline(song) : undefined);
	const total = $derived(timeline?.bars.length ?? 0);

	const view = $derived<View>({
		written: song?.key,
		shown: song?.key && stored ? transposeKey(song.key, stored.transpose) : undefined,
		numbers: prefs.numbers
	});

	// THE PLAYHEAD

	// The tempo starts as written and can be nudged while playing; the song text is not changed.
	let nudgedTempo = $state<number>();
	const tempo = $derived(nudgedTempo ?? song?.tempo);
	const beats = $derived(song?.time.beats ?? 4);
	const duration = $derived(barDuration(beats, tempo));

	let playhead = $state<Playhead>({ bar: 0, startedAt: null });
	let now = $state(performance.now());
	const running = $derived(playhead.startedAt !== null);

	const at = $derived(position(playhead, now, duration, total));
	const barIndex = $derived(at.bar);
	const beat = $derived(Math.min(Math.floor(at.progress * beats), beats - 1));
	const ended = $derived(at.ended);

	// While the playhead runs, time moves with the screen's frames.
	$effect(() => {
		if (!running || ended) return;
		let frame = requestAnimationFrame(function tick(time) {
			now = time;
			frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	const current = $derived(timeline?.bars[barIndex]);
	const step = $derived(current && timeline?.steps[current.step]);
	const next = $derived(current && timeline?.steps[current.step + 1]);
	const stepBars = $derived(
		step && timeline ? timeline.bars.slice(step.first, step.first + step.length) : []
	);
	const nextBars = $derived(
		next && timeline ? timeline.bars.slice(next.first, next.first + Math.min(next.length, 8)) : []
	);

	const where = $derived.by(() => {
		if (!step || !current) return '';
		const pass = step.occurrences > 1 ? ` ${step.occurrence}` : '';
		return `${step.section.name}${pass} · bar ${current.index + 1} of ${step.length}`;
	});

	/** The band is on beat 1: start, or snap to the nearest bar. Without a tempo, the next bar. */
	function tap() {
		now = performance.now();
		if (tempo) playhead = resync(playhead, now, duration, total);
		else playhead = { bar: Math.min(barIndex + 1, total - 1), startedAt: null };
	}

	function goToStep(index: number) {
		const target = timeline?.steps[index];
		if (!target) return;
		now = performance.now();
		playhead = jump(playhead, target.first, now);
	}

	function changeTempo(by: number) {
		const changed = Math.min(Math.max((tempo ?? 100) + by, 20), 400);
		now = performance.now();
		playhead = retime(playhead, now, duration, barDuration(beats, changed), total);
		nudgedTempo = changed;
	}

	const exit = () => goto(resolve('/song/[id]', { id }));

	// A Bluetooth page-turner pedal sends the arrow keys, so it works like the keyboard.
	function onkeydown(event: KeyboardEvent) {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const action = {
			ArrowLeft: () => goToStep((current?.step ?? 0) - 1),
			ArrowRight: () => goToStep((current?.step ?? 0) + 1),
			' ': tap,
			Escape: exit
		}[event.key];
		if (!action) return;
		event.preventDefault();
		if (!event.repeat) void action();
	}

	// Space on a focused button would also click it; the key is handled above.
	function onkeyup(event: KeyboardEvent) {
		if (event.key === ' ') event.preventDefault();
	}

	// Keep the screen awake while stage mode is open. The lock is dropped whenever the page is
	// hidden, so it is taken again each time the page comes back.
	$effect(() => {
		if (!('wakeLock' in navigator)) return;
		let lock: WakeLockSentinel | undefined;
		let closed = false;

		const acquire = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				const taken = await navigator.wakeLock.request('screen');
				if (closed) void taken.release();
				else lock = taken;
			} catch {
				// Refused, for instance on low battery. Nothing to do about it.
			}
		};

		const onVisibilityChange = () => void acquire();
		onVisibilityChange();
		document.addEventListener('visibilitychange', onVisibilityChange);
		return () => {
			closed = true;
			document.removeEventListener('visibilitychange', onVisibilityChange);
			void lock?.release();
		};
	});
</script>

<svelte:head>
	<title>{song?.title ?? 'Barsheets'}</title>
	<meta name="theme-color" content="#0b1f1d" />
</svelte:head>

<svelte:window {onkeydown} {onkeyup} />

{#if stored && song && timeline}
	<div class="stage dark">
		<header class="topbar">
			<div class="titles">
				<h1>{song.title ?? 'Untitled'}</h1>
				<div class="subtitle" aria-live="off">{where}</div>
			</div>
			<div class="actions">
				<button
					class="btn square"
					type="button"
					aria-label="Slower"
					onclick={() => changeTempo(-2)}
				>
					−
				</button>
				<div class="tempo">{tempo ? `${tempo} bpm` : 'no tempo'}</div>
				<button class="btn square" type="button" aria-label="Faster" onclick={() => changeTempo(2)}>
					+
				</button>
				<button class="btn exit" type="button" onclick={exit}>Exit</button>
			</div>
		</header>

		{#if current && step}
			<nav class="flow" aria-label="Flow">
				{#each timeline.steps as flowStep, i (i)}
					<button
						type="button"
						class:played={i < current.step}
						class:current={i === current.step}
						aria-current={i === current.step ? 'step' : undefined}
						title={flowStep.section.name}
						onclick={() => goToStep(i)}
					>
						{flowStep.section.id}
					</button>
				{/each}
			</nav>

			<main>
				<SectionHead {song} section={step.section} />
				<div class="bars" style:--rows={Math.ceil(stepBars.length / 4)}>
					{#each stepBars as played (played.index)}
						{@const isCurrent = played.index === current.index}
						<div
							class="bar"
							class:played={played.index < current.index}
							class:current={isCurrent}
							class:split={played.bar.items.length > 1}
						>
							<div class="chords">
								{#if played.bar.same}
									<span>%</span>
								{:else}
									{#each played.bar.items as item, i (i)}
										<ChordName
											label={itemLabel(item, view)}
											numbers={view.numbers && !!item.chord}
										/>
									{/each}
								{/if}
							</div>
							{#if isCurrent && tempo}
								<div class="beats" aria-hidden="true">
									{#each { length: beats }, i (i)}
										<span class:on={running && i <= beat}></span>
									{/each}
								</div>
							{:else if played.bar.note}
								<div class="note">{formatNote(played.bar.note)}</div>
							{/if}
						</div>
					{/each}
				</div>
			</main>

			<div class="next">
				{#if next}
					<div class="next-head">
						<span class="label">Next</span>
						<span class="next-name">{next.section.id} {next.section.name}</span>
						{#if next.section.cue}
							<span class="next-cue">{next.section.cue}</span>
						{/if}
					</div>
					<div class="next-bars">
						{#each nextBars as played (played.index)}
							<div class="next-bar">
								{#if played.bar.same}
									%
								{:else}
									{#each played.bar.items as item, i (i)}
										<ChordName
											label={itemLabel(item, view)}
											numbers={view.numbers && !!item.chord}
										/>
									{/each}
								{/if}
							</div>
						{/each}
					</div>
				{:else}
					<div class="next-head"><span class="label">Last section</span></div>
				{/if}
			</div>

			<footer>
				<div class="controls">
					<button
						class="btn"
						type="button"
						disabled={current.step === 0}
						onclick={() => goToStep(current.step - 1)}
					>
						Previous section
					</button>
					<button class="btn primary" type="button" onclick={tap}>
						{#if !tempo}
							Next bar
						{:else if running && !ended}
							Tap on beat 1 to resync
						{:else}
							Tap on beat 1 to start
						{/if}
					</button>
					<button
						class="btn"
						type="button"
						disabled={!next}
						onclick={() => goToStep(current.step + 1)}
					>
						Next section
					</button>
				</div>
				<p class="hint">
					A Bluetooth pedal sends the arrow keys: left and right jump sections, space
					{tempo ? 'resyncs' : 'moves to the next bar'}
				</p>
			</footer>
		{:else}
			<p class="hint">This song has no bars to play yet.</p>
		{/if}
	</div>
{:else}
	<Missing />
{/if}

<style>
	.stage {
		display: flex;
		flex-direction: column;
		gap: 16px;
		height: 100dvh;
		padding: var(--page-pad);
		background: var(--page);
		color: var(--text);
	}

	.topbar .titles {
		flex-direction: row;
		align-items: baseline;
		gap: 14px;
	}

	h1 {
		font-size: 22px;
	}

	.tempo {
		min-width: 84px;
		font: 600 18px var(--font-display);
		text-align: center;
	}

	.exit {
		margin-left: 12px;
	}

	/* FLOW STRIP */
	.flow {
		display: flex;
		gap: var(--gap);
	}

	.flow button {
		flex: 1;
		min-width: 0;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: var(--surface-raised);
		color: var(--text);
		font: 600 14px var(--font-display);
		cursor: pointer;
	}

	.flow .played {
		background: var(--surface);
		color: var(--text-muted);
	}

	.flow .current {
		background: var(--current);
		color: var(--ink);
	}

	/* CURRENT SECTION */
	main {
		--badge-size: 28px;
		--name-size: 18px;
		--cue-size: 15px;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 10px;
		min-height: 0;
	}

	.bars {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		/* Full size while the section fits; a long section shrinks its rows to stay on screen. */
		grid-template-rows: repeat(var(--rows), minmax(0, 132px));
		gap: 10px;
		min-height: 0;
	}

	.bar {
		container-type: size;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 8px;
		min-width: 0;
		padding: 0 20px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
	}

	.bar.played {
		border-color: transparent;
		background: var(--surface-dim);
		color: var(--text-muted);
	}

	.bar.current {
		border-color: var(--current);
		outline: 3px solid var(--current);
		outline-offset: -3px;
		background: var(--current-fill);
	}

	.chords {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		font-family: var(--font-display);
		font-size: min(52px, 46cqh, 24cqw);
		font-weight: 600;
		line-height: 1;
	}

	.split .chords {
		font-size: min(40px, 40cqh, 15cqw);
	}

	.note {
		overflow: hidden;
		color: var(--current);
		font-size: min(15px, 14cqh);
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.played .note {
		color: var(--text-muted);
		font-weight: 400;
	}

	.beats {
		display: flex;
		gap: 8px;
	}

	.beats span {
		width: min(14px, 12cqh);
		height: min(14px, 12cqh);
		border: 2px solid var(--current);
		border-radius: 50%;
	}

	.beats .on {
		background: var(--current);
	}

	/* NEXT SECTION */
	.next {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.next-head {
		display: flex;
		align-items: baseline;
		gap: 12px;
		overflow: hidden;
		white-space: nowrap;
	}

	.next-name {
		font-weight: 600;
	}

	.next-cue {
		color: var(--text-muted);
		font-style: italic;
	}

	.next-bars {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: var(--gap);
	}

	.next-bar {
		display: flex;
		align-items: center;
		justify-content: space-evenly;
		gap: 4px;
		height: 52px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface-dim);
		font: 600 clamp(12px, 1.7vw, 20px) var(--font-display);
	}

	/* CONTROLS */
	footer {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.controls {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
	}

	.controls .btn {
		height: 62px;
		border-radius: 12px;
		font-size: 16px;
		font-weight: 600;
	}

	.hint {
		margin: 0;
		color: var(--text-muted);
		font-size: 13px;
		text-align: center;
	}

	@media (max-height: 560px) {
		.hint,
		.next {
			display: none;
		}
	}
</style>
