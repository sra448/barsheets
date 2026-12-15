<script lang="ts">
	import { barsheetsIn, joinSongs } from '#lib/core/files.js';

	type Props = {
		open: boolean;
		/** Whether a song is not among the stored ones yet. */
		isNew: (text: string) => boolean;
		/** Called with the songs to add. */
		onimport: (texts: string[]) => void;
		onclose: () => void;
	};

	let { open, isNew, onimport, onclose }: Props = $props();

	const PLACEHOLDER = 'title: My song\nkey: Am\n\n[V] Verse\n| Am | F | C | G |';

	let dialog = $state<HTMLDialogElement>();
	let files = $state<HTMLInputElement>();
	let text = $state('');
	let trouble = $state('');

	$effect(() => {
		if (open) {
			text = '';
			trouble = '';
			dialog?.showModal();
		} else dialog?.close();
	});

	const found = $derived(barsheetsIn(text));
	const fresh = $derived(found.filter(isNew));

	const count = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

	const status = $derived.by(() => {
		if (trouble) return trouble;
		if (text.trim() === '') return '';
		if (found.length === 0) return 'This does not read as a barsheet.';
		const known = found.length - fresh.length;
		if (fresh.length === 0) {
			return found.length === 1 ? 'You have this song already.' : 'You have all of these already.';
		}
		return (
			`${count(found.length)} found` + (known > 0 ? `, ${known} of them you have already.` : '.')
		);
	});

	async function paste() {
		try {
			text = await navigator.clipboard.readText();
			trouble = '';
		} catch {
			trouble = 'The browser did not allow reading the clipboard. Paste into the field instead.';
		}
	}

	async function openFiles() {
		const picked = [...(files?.files ?? [])];
		if (picked.length === 0) return;
		text = joinSongs(await Promise.all(picked.map((file) => file.text())));
		trouble = '';
		if (files) files.value = '';
	}
</script>

<!-- A click outside the card lands on the dialog itself, which is its backdrop. -->
<dialog bind:this={dialog} {onclose} onclick={(event) => event.target === dialog && dialog.close()}>
	{#if open}
		<div class="card">
			<header>
				<h2>Import songs</h2>
				<button class="btn square" type="button" aria-label="Close" onclick={() => dialog?.close()}>
					×
				</button>
			</header>
			<p>
				Paste one song or many here, or open a file. Several songs are separated by a line of
				dashes, as in an export.
			</p>
			<textarea
				bind:value={text}
				rows="12"
				spellcheck="false"
				autocapitalize="off"
				placeholder={PLACEHOLDER}
				oninput={() => (trouble = '')}></textarea>
			<input
				bind:this={files}
				type="file"
				accept=".txt,text/plain"
				multiple
				hidden
				onchange={openFiles}
			/>
			<div class="actions">
				<span class="notice" role="status">{status}</span>
				<button class="btn" type="button" onclick={paste}>Paste</button>
				<button class="btn" type="button" onclick={() => files?.click()}>Open file</button>
				<button
					class="btn primary"
					type="button"
					disabled={fresh.length === 0}
					onclick={() => onimport(fresh)}
				>
					{fresh.length > 0 ? `Add ${count(fresh.length)}` : 'Import'}
				</button>
			</div>
		</div>
	{/if}
</dialog>

<style>
	dialog {
		width: min(720px, calc(100vw - 28px));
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
		gap: 14px;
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
		font: 700 30px/1.1 var(--font-display);
	}

	p {
		margin: 0;
		color: var(--text-muted);
		font-size: 17px;
		line-height: 1.4;
	}

	textarea {
		width: 100%;
		max-height: 50dvh;
		padding: 12px 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--page);
		color: var(--text);
		font: 15px/1.5 var(--font-mono);
		resize: none;
		white-space: pre;
	}

	textarea::placeholder {
		color: var(--text-muted);
		opacity: 0.6;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.notice {
		flex: 1;
		min-width: 160px;
		font-size: 16px;
	}
</style>
