<script lang="ts">
	import { download } from '#lib/songs.svelte.js';

	type Props = {
		/** All songs as one text; the card is open while there is one. */
		text: string | undefined;
		/** How many songs the text holds. */
		count: number;
		onclose: () => void;
	};

	let { text, count, onclose }: Props = $props();

	let dialog = $state<HTMLDialogElement>();
	let field = $state<HTMLTextAreaElement>();
	let notice = $state('');

	$effect(() => {
		if (text !== undefined) {
			notice = '';
			dialog?.showModal();
		} else dialog?.close();
	});

	async function copy() {
		if (text === undefined) return;
		try {
			await navigator.clipboard.writeText(text);
			notice = 'Copied.';
		} catch {
			// The text is selected instead, so the player can copy it by hand.
			field?.select();
			notice = 'The browser did not allow copying. The text is selected: copy it by hand.';
		}
	}

	function save() {
		if (text === undefined) return;
		download(`barsheets-${new Date().toISOString().slice(0, 10)}.txt`, text);
	}
</script>

<!-- A click outside the card lands on the dialog itself, which is its backdrop. -->
<dialog bind:this={dialog} {onclose} onclick={(event) => event.target === dialog && dialog.close()}>
	{#if text !== undefined}
		<div class="card">
			<header>
				<h2>{count === 1 ? 'Your song' : `All ${count} songs`}</h2>
				<button class="btn square" type="button" aria-label="Close" onclick={() => dialog?.close()}>
					×
				</button>
			</header>
			<p>
				This is everything, as one text. Copy it and paste it on another device, or keep it as a
				file.
			</p>
			<textarea bind:this={field} readonly rows="12" spellcheck="false" value={text}></textarea>
			<div class="actions">
				<span class="notice" role="status">{notice}</span>
				<button class="btn" type="button" onclick={save}>Save as file</button>
				<button class="btn primary" type="button" onclick={copy}>Copy</button>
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

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.notice {
		flex: 1;
		min-width: 120px;
		font-size: 16px;
	}
</style>
