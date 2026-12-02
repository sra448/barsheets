<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { EXAMPLE_SONG, NEW_SONG } from '#lib/core/example.js';
	import { joinSongs } from '#lib/core/files.js';
	import { formatKey } from '#lib/core/key.js';
	import { parse } from '#lib/core/parse.js';
	import { download, importSongs, songStore } from '#lib/songs.svelte.js';

	let query = $state('');
	let notice = $state('');
	let files = $state<HTMLInputElement>();

	const songs = $derived(
		songStore.all
			.map((stored) => ({ stored, song: parse(stored.text) }))
			.sort((a, b) => (a.song.title ?? '').localeCompare(b.song.title ?? ''))
	);

	const found = $derived(
		songs.filter(({ song }) =>
			(song.title ?? '').toLowerCase().includes(query.trim().toLowerCase())
		)
	);

	async function create() {
		const song = songStore.create(NEW_SONG);
		await goto(resolve('/song/[id]/edit', { id: song.id }));
	}

	async function importFiles() {
		const picked = [...(files?.files ?? [])];
		const added = importSongs(await Promise.all(picked.map((file) => file.text())));
		notice =
			added === 0 ? 'Nothing new in there.' : `Added ${added} ${added === 1 ? 'song' : 'songs'}.`;
		if (files) files.value = '';
	}

	function exportAll() {
		const date = new Date().toISOString().slice(0, 10);
		download(`barsheets-${date}.txt`, joinSongs(songs.map(({ stored }) => stored.text)));
	}

	function remove(id: string, title: string) {
		if (confirm(`Delete “${title}”? This cannot be undone.`)) songStore.remove(id);
	}
</script>

<svelte:head>
	<title>Barsheets</title>
</svelte:head>

<div class="screen">
	<header class="topbar">
		<div class="titles">
			<h1>Barsheets</h1>
			<div class="subtitle">
				{songs.length === 1 ? '1 song' : `${songs.length} songs`}, stored in this browser
			</div>
		</div>
		<div class="actions">
			<input
				bind:this={files}
				type="file"
				accept=".txt,text/plain"
				multiple
				hidden
				onchange={importFiles}
			/>
			<button class="btn" type="button" onclick={() => files?.click()}>Import</button>
			<button class="btn" type="button" disabled={songs.length === 0} onclick={exportAll}>
				Export all
			</button>
			<button class="btn primary" type="button" onclick={create}>New barsheet</button>
		</div>
	</header>

	{#if songStore.failure}
		<p class="notice" role="alert">
			The browser’s storage is not available ({songStore.failure}), so songs will not be kept.
		</p>
	{/if}
	{#if notice}
		<p class="notice" role="status">{notice}</p>
	{/if}

	{#if songs.length > 5}
		<input class="search" type="search" placeholder="Search songs" bind:value={query} />
	{/if}

	{#if !songStore.loaded}
		<!-- Reading the songs takes a moment; show nothing rather than "no songs". -->
	{:else if songs.length === 0}
		<div class="empty">
			<p>
				No songs yet. Start a new barsheet, import your files, or have a look at the example song
				first.
			</p>
			<button class="btn" type="button" onclick={() => songStore.create(EXAMPLE_SONG)}>
				Add the example song
			</button>
		</div>
	{:else}
		<ul>
			{#each found as { stored, song } (stored.id)}
				<li>
					<a class="song" href={resolve('/song/[id]', { id: stored.id })}>
						<span class="title">{song.title ?? 'Untitled'}</span>
						<span class="facts">
							{[song.key && formatKey(song.key), song.tempo && `${song.tempo} bpm`]
								.filter(Boolean)
								.join(' · ')}
						</span>
					</a>
					<button
						class="btn"
						type="button"
						aria-label="Delete {song.title ?? 'Untitled'}"
						onclick={() => remove(stored.id, song.title ?? 'Untitled')}
					>
						Delete
					</button>
				</li>
			{:else}
				<li class="none">No song matches “{query}”.</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.screen {
		display: flex;
		flex-direction: column;
		gap: 18px;
		max-width: 860px;
		margin: 0 auto;
		padding: var(--page-pad);
	}

	.notice {
		margin: 0;
		padding: 10px 14px;
		border-radius: 10px;
		background: var(--strip);
	}

	.search {
		height: 44px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--text);
		font: inherit;
		font-size: 15px;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 520px;
		color: var(--text-muted);
		line-height: 1.5;
	}

	.empty p {
		margin: 0;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		gap: var(--gap);
	}

	.song {
		display: flex;
		flex: 1;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		min-width: 0;
		min-height: 44px;
		padding: 10px 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--text);
		text-decoration: none;
	}

	.song:hover {
		border-color: var(--select);
	}

	.title {
		overflow: hidden;
		font: 600 18px var(--font-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.facts {
		flex-shrink: 0;
		color: var(--text-muted);
	}

	.none {
		color: var(--text-muted);
	}
</style>
