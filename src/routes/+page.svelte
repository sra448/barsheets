<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { EXAMPLE_SONG, NEW_SONG } from '#lib/core/example.js';
	import { barsheetsIn, joinSongs } from '#lib/core/files.js';
	import { formatKey } from '#lib/core/key.js';
	import { parse } from '#lib/core/parse.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { importSongs, songStore } from '#lib/songs.svelte.js';
	import ExportCard from '#lib/ui/ExportCard.svelte';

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

	// CLIPBOARD

	// Barsheets found on the clipboard that are not among the songs yet, offered in a banner.
	let offered = $state<string[]>([]);
	let seen = '';
	let declined = '';

	const isNew = (text: string) => !songStore.all.some((song) => song.text.trim() === text.trim());
	const titleOf = (text: string) => parse(text).title ?? 'Untitled';

	async function add(texts: string[]) {
		const created = texts.filter(isNew).map((text) => songStore.create(text));
		offered = [];
		if (created.length === 1) await goto(resolve('/song/[id]', { id: created[0].id }));
		else notice = `Added ${created.length} songs.`;
	}

	async function paste() {
		let text: string;
		try {
			text = await navigator.clipboard.readText();
		} catch {
			notice = 'The browser did not allow reading the clipboard.';
			return;
		}
		const found = barsheetsIn(text);
		const fresh = found.filter(isNew);
		if (found.length === 0) notice = 'The clipboard does not hold a barsheet.';
		else if (fresh.length === 0) notice = 'That barsheet is among your songs already.';
		else await add(fresh);
	}

	/**
	 * Looks at the clipboard without being asked, which only some browsers allow and only once
	 * the player has said yes to it. Everywhere else the Paste button does the same on a tap.
	 */
	async function peek() {
		try {
			const allowed = await navigator.permissions.query({
				name: 'clipboard-read' as PermissionName
			});
			if (allowed.state !== 'granted' || !document.hasFocus()) return;
			const text = await navigator.clipboard.readText();
			seen = text;
			offered = text === declined ? [] : barsheetsIn(text).filter(isNew);
		} catch {
			// No such permission in this browser: nothing to offer.
		}
	}

	// "Not now" holds for what is on the clipboard at that moment, not for what comes after.
	function decline() {
		declined = seen;
		offered = [];
	}

	$effect(() => {
		void songStore.ready.then(peek);
	});

	// All songs as one text, while the export card is open.
	let exported = $state<string>();

	function exportAll() {
		exported = joinSongs(songs.map(({ stored }) => stored.text));
	}

	function remove(id: string, title: string) {
		if (confirm(`Delete “${title}”? This cannot be undone.`)) songStore.remove(id);
	}
</script>

<svelte:head>
	<title>Barsheets</title>
</svelte:head>

<svelte:window onfocus={peek} />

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
			<button
				class="btn"
				class:on={prefs.dark}
				type="button"
				aria-pressed={prefs.dark}
				onclick={() => (prefs.dark = !prefs.dark)}
			>
				Dark
			</button>
			<button class="btn" type="button" title="Add the barsheet on the clipboard" onclick={paste}>
				Paste
			</button>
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

	{#if offered.length > 0}
		<div class="notice offer" role="status">
			<span>
				{#if offered.length === 1}
					The clipboard holds a barsheet: <strong>{titleOf(offered[0])}</strong>
				{:else}
					The clipboard holds {offered.length} barsheets
				{/if}
			</span>
			<button class="btn primary" type="button" onclick={() => add(offered)}>
				{offered.length === 1 ? 'Add it' : 'Add them'}
			</button>
			<button class="btn" type="button" onclick={decline}>Not now</button>
		</div>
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
						<span class="name">
							<span class="title">{song.title ?? 'Untitled'}</span>
							{#if song.headers.artist}
								<span class="artist">{song.headers.artist}</span>
							{/if}
						</span>
						<span class="facts">
							{[song.key && formatKey(song.key), song.tempo && `${song.tempo} bpm`]
								.filter(Boolean)
								.join(' · ')}
						</span>
					</a>
					<button
						class="btn delete"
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

<ExportCard text={exported} count={songs.length} onclose={() => (exported = undefined)} />

<style>
	.screen {
		display: flex;
		flex-direction: column;
		gap: 22px;
		max-width: 980px;
		margin: 0 auto;
		padding: var(--page-pad);
	}

	h1 {
		font-size: clamp(28px, 3.6vw, 40px);
	}

	.subtitle {
		font-size: 17px;
	}

	.notice {
		margin: 0;
		padding: 12px 16px;
		font-size: 17px;
		border-radius: 10px;
		background: var(--strip);
	}

	.offer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}

	.offer span {
		flex: 1;
		min-width: 200px;
	}

	.search {
		height: 56px;
		padding: 0 18px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--text);
		font: inherit;
		font-size: 19px;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 620px;
		color: var(--text-muted);
		font-size: 18px;
		line-height: 1.5;
	}

	.empty p {
		margin: 0;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		gap: 8px;
	}

	.song {
		display: flex;
		flex: 1;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		min-width: 0;
		min-height: 68px;
		padding: 14px 20px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--text);
		text-decoration: none;
	}

	.song:hover {
		border-color: var(--select);
	}

	.name {
		display: flex;
		align-items: baseline;
		gap: 14px;
		min-width: 0;
	}

	.title {
		overflow: hidden;
		font: 600 26px var(--font-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.artist {
		overflow: hidden;
		color: var(--text-muted);
		font-size: 18px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.facts {
		flex-shrink: 0;
		color: var(--text-muted);
		font-size: 19px;
		font-weight: 500;
	}

	.delete {
		height: auto;
		padding: 0 20px;
		color: var(--text-muted);
		font-size: 16px;
	}

	.none {
		font-size: 18px;
	}

	/* On a narrow screen a song's row stacks: title, artist, then key and tempo. */
	@media (max-width: 640px) {
		.song,
		.name {
			flex-direction: column;
			align-items: flex-start;
			gap: 2px;
		}

		.song {
			padding: 12px 16px;
		}

		.title,
		.artist {
			max-width: 100%;
		}

		.title {
			font-size: 22px;
		}

		.name {
			max-width: 100%;
		}

		.delete {
			padding: 0 14px;
		}
	}

	.none {
		color: var(--text-muted);
	}
</style>
