<script lang="ts">
	import { type ChordSymbol, formatChord } from '#lib/core/chord.js';
	import { chordName, chordNotes, semitoneOf, voicing } from '#lib/core/notes.js';
	import { format } from '#lib/theory/index.js';
	import Keyboard from './Keyboard.svelte';

	type Props = {
		/** The chord to explain; the card is open while there is one. */
		chord: ChordSymbol | undefined;
		onclose: () => void;
	};

	let { chord, onclose }: Props = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (chord) dialog?.showModal();
		else dialog?.close();
	});

	const tones = $derived(chord ? chordNotes(chord) : undefined);
	// The chart writes chords short ('BΔ7', 'Bsus'); the card says the name in full.
	const name = $derived(chord ? chordName(chord) : undefined);
	// A bass note that the chord does not have anyway is one more note to play.
	const bass = $derived(chord?.bass && chord.bass !== chord.root ? chord.bass : undefined);

	// What a player in a band can leave out, and what is enough.
	const less = $derived(chord ? voicing(chord) : undefined);
	const enough = $derived(new Set(less?.enough.map((tone) => tone.step)));
	const names = (tones: { note: Parameters<typeof format>[0] }[]) =>
		tones.map((tone) => format(tone.note));

	// The chord in root position, with the bass of a slash chord below it.
	const keyboard = $derived.by(() => {
		if (!chord) return undefined;
		const low = bass ? semitoneOf(bass) : undefined;
		let root = semitoneOf(chord.root);
		if (low !== undefined && root <= low) root += 12;

		const marks: [number, 'tone' | 'spare' | 'bass'][] = (tones ?? []).map((tone) => [
			root + tone.semitones,
			less && !enough.has(tone.step) ? 'spare' : 'tone'
		]);
		if (marks.length === 0) marks.push([root, 'tone']);
		if (low !== undefined) marks.push([low, 'bass']);

		const highest = Math.max(...marks.map(([index]) => index));
		return { marked: new Map(marks), octaves: Math.max(2, Math.ceil((highest + 1) / 12)) };
	});
</script>

<!-- A click outside the card lands on the dialog itself, which is its backdrop. -->
<dialog bind:this={dialog} {onclose} onclick={(event) => event.target === dialog && dialog.close()}>
	{#if chord}
		<div class="card">
			<header>
				<div class="names">
					<h2>{formatChord(chord)}</h2>
					{#if name}
						<p class="name">{name}</p>
					{/if}
				</div>
				<button class="btn square" type="button" aria-label="Close" onclick={() => dialog?.close()}>
					×
				</button>
			</header>

			{#if tones}
				<ol>
					{#each tones as tone (tone.step)}
						<li class:spare={less && !enough.has(tone.step)}>
							<span class="note">{format(tone.note)}</span>
							<span class="step">{tone.step}</span>
						</li>
					{/each}
				</ol>
			{:else}
				<p>
					Barsheets does not know what “{chord.quality}” adds to the chord, so it can only show the
					root: {format(chord.root)}.
				</p>
			{/if}

			{#if bass}
				<p class="bass"><span class="swatch"></span>{format(bass)} in the bass</p>
			{/if}

			{#if keyboard}
				<Keyboard {...keyboard} />
			{/if}

			{#if less}
				<!-- What is enough once someone else plays the root: the smallest set, and the chord
				     without its root when that is a chord the player knows by another name. -->
				<div class="less">
					<h3>With bass</h3>
					<div class="option">
						<span class="notes">{names(less.enough).join(' ')}</span>
					</div>
					{#if less.shape}
						<div class="option">
							<span class="or">or</span>
							<span class="notes">{names(less.shape.tones).join(' ')}</span>
							<span class="same">= {less.shape.name}</span>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</dialog>

<style>
	dialog {
		width: min(560px, calc(100vw - 28px));
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--card);
		color: var(--text);
		box-shadow: 0 18px 50px oklch(from var(--ink) l c h / 0.25);
	}

	dialog::backdrop {
		background: oklch(from var(--ink) l c h / 0.35);
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding: 20px 24px 24px;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	h2 {
		margin: 0;
		font: 700 40px/1.1 var(--font-display);
	}

	.names {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 16px;
		min-width: 0;
	}

	.name {
		color: var(--text-muted);
		font-size: 21px;
		font-weight: 500;
	}

	ol {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-width: 64px;
		padding: 10px 12px;
		border-radius: var(--radius);
		background: var(--strip);
	}

	.note {
		font: 600 30px/1.1 var(--font-display);
	}

	.step {
		color: var(--text-muted);
		font-size: 15px;
	}

	/* A note the player can leave out. */
	li.spare {
		background: none;
		box-shadow: inset 0 0 0 1.5px var(--strip);
	}

	li.spare .note {
		color: var(--text-muted);
	}

	.less {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 18px;
		padding-top: 14px;
		border-top: 1px solid var(--border);
	}

	h3 {
		margin: 0;
		color: var(--text-muted);
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.option {
		display: flex;
		align-items: baseline;
		gap: 8px;
	}

	.notes {
		font: 600 24px/1.2 var(--font-display);
		word-spacing: 0.15em;
	}

	.or,
	.same {
		color: var(--text-muted);
		font-size: 17px;
	}

	.same {
		font-weight: 600;
	}
</style>
