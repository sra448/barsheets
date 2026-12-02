<script lang="ts">
	import type { ChordLabel } from '#lib/core/key.js';

	type Props = {
		label: ChordLabel;
		/** Numbers get their quality raised, so 5 with a 7th does not read as fifty-seven. */
		numbers?: boolean;
	};

	let { label, numbers = false }: Props = $props();
</script>

<span class="chord">
	{label.root}{#if numbers}<sup>
			{label.quality}
		</sup>{:else}{label.quality}{/if}{#if label.bass}/{label.bass}{/if}
</span>

<style>
	.chord {
		white-space: nowrap;
	}

	sup {
		font-size: 0.6em;
		line-height: 0;
	}
</style>
