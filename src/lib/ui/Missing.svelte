<script lang="ts">
	import { resolve } from '$app/paths';
	import { songStore } from '#lib/songs.svelte.js';
</script>

<!-- Shown in place of a song screen while the songs load, or when the song is not there. -->
{#if songStore.loaded}
	<div class="missing">
		<h1>No such song</h1>
		<p>This song is not stored in this browser. Songs stay on the device they were entered on.</p>
		<a class="btn" href={resolve('/')}>All songs</a>
	</div>
{/if}

<style>
	.missing {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 480px;
		padding: var(--page-pad);
	}

	p {
		margin: 0;
		color: var(--text-muted);
		line-height: 1.5;
	}
</style>
