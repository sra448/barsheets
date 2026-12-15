import { splitSongs, tidy } from './core/files.js';

// Songs live in this browser's IndexedDB and nowhere else. A stored song is its text plus the
// little that is not part of the chart: how far the player has transposed it.

export type StoredSong = {
	id: string;
	text: string;
	/** Semitones above the written key the song is shown in. */
	transpose: number;
	updatedAt: number;
};

const DB_NAME = 'barsheets';
const STORE = 'songs';

let database: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
	database ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB failed'));
	});
	return database;
}

async function run<T>(
	mode: IDBTransactionMode,
	action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const request = action(db.transaction(STORE, mode).objectStore(STORE));
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB failed'));
	});
}

const songs = $state<StoredSong[]>([]);
let loaded = $state(false);
let failure = $state<string>();

const loading = run('readonly', (store) => store.getAll() as IDBRequest<StoredSong[]>)
	.then((stored) => {
		songs.push(...stored);
		// Songs pasted in before pasting tidied them may still carry indented lines.
		for (const song of songs) {
			const tidied = tidy(song.text);
			if (tidied === song.text) continue;
			song.text = tidied;
			persist(song);
		}
	})
	.catch((error: unknown) => {
		failure = error instanceof Error ? error.message : String(error);
	})
	.finally(() => {
		loaded = true;
	});

function persist(song: StoredSong): void {
	void run('readwrite', (store) => store.put($state.snapshot(song))).catch((error: unknown) => {
		failure = error instanceof Error ? error.message : String(error);
	});
}

export const songStore = {
	/** Resolves once the songs have been read from the database. */
	ready: loading,

	get loaded(): boolean {
		return loaded;
	},

	/** Why the browser's storage could not be used, if it could not. */
	get failure(): string | undefined {
		return failure;
	},

	get all(): StoredSong[] {
		return songs;
	},

	get(id: string): StoredSong | undefined {
		return songs.find((song) => song.id === id);
	},

	create(text: string): StoredSong {
		// Ask the browser not to evict the songs when it runs low on space.
		if (songs.length === 0) void navigator.storage?.persist?.();
		songs.push({ id: crypto.randomUUID(), text, transpose: 0, updatedAt: Date.now() });
		const song = songs[songs.length - 1];
		persist(song);
		return song;
	},

	/** Changes a song's text or transposition and saves it. */
	update(id: string, changes: Partial<Pick<StoredSong, 'text' | 'transpose'>>): void {
		const song = this.get(id);
		if (!song) return;
		if (changes.text !== undefined && changes.text !== song.text) song.updatedAt = Date.now();
		Object.assign(song, changes);
		persist(song);
	},

	remove(id: string): void {
		const index = songs.findIndex((song) => song.id === id);
		if (index === -1) return;
		songs.splice(index, 1);
		void run('readwrite', (store) => store.delete(id));
	}
};

// FILES

/** Hands a text file to the browser to save. */
export function download(name: string, text: string): void {
	const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
	const link = Object.assign(document.createElement('a'), { href: url, download: name });
	link.click();
	URL.revokeObjectURL(url);
}

/** Adds every song found in the given texts, skipping ones that are stored already. */
export function importSongs(texts: string[]): number {
	let added = 0;
	for (const text of texts.flatMap(splitSongs)) {
		if (songStore.all.some((song) => tidy(song.text).trim() === text.trim())) continue;
		songStore.create(text);
		added++;
	}
	return added;
}
