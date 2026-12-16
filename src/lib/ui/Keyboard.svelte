<script lang="ts">
	type Props = {
		/** Keys to mark, counted in semitones from the lowest C. */
		marked: Map<number, 'tone' | 'spare' | 'bass'>;
		octaves: number;
	};

	let { marked, octaves }: Props = $props();

	const WHITE = [0, 2, 4, 5, 7, 9, 11];
	const BLACK = [1, 3, 6, 8, 10];
	const W = 20;
	const H = 72;

	const keys = $derived(
		Array.from({ length: octaves }, (_, octave) => octave).flatMap((octave) => [
			...WHITE.map((semitone, i) => ({
				black: false,
				index: octave * 12 + semitone,
				x: (octave * 7 + i) * W
			})),
			...BLACK.map((semitone) => ({
				black: true,
				index: octave * 12 + semitone,
				// A black key sits on the line between the two white keys around it.
				x: (octave * 7 + WHITE.findIndex((white) => white > semitone)) * W - 6
			}))
		])
	);
</script>

<svg viewBox="-1 -1 {octaves * 7 * W + 2} {H + 2}" role="img" aria-label="The notes on a keyboard">
	{#each keys as key (key.index)}
		{@const mark = marked.get(key.index)}
		<rect
			class={[key.black ? 'black' : 'white', mark]}
			x={key.x}
			y="0"
			width={key.black ? 12 : W}
			height={key.black ? 44 : H}
			rx="2"
		/>
		{#if mark}
			<circle
				class={['dot', mark]}
				cx={key.x + (key.black ? 6 : W / 2)}
				cy={key.black ? 33 : 60}
				r="4.5"
			/>
		{/if}
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		max-height: 150px;
	}

	/* A keyboard is black and white in either mode. */
	rect {
		stroke: var(--ink);
		stroke-width: 1;
	}

	.white {
		fill: var(--white);
	}

	.black {
		fill: var(--ink);
	}

	.dot {
		fill: var(--amber-glow);
		stroke: var(--ink);
		stroke-width: 1;
	}

	.dot.bass {
		fill: var(--sea-green);
	}

	/* A note that can be left out: a ring instead of a dot. */
	.dot.spare {
		fill: var(--white);
		stroke: var(--amber-glow);
		stroke-width: 2.5;
	}

	.black + .dot.spare {
		fill: var(--ink);
	}
</style>
