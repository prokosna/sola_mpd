import type { CoverArtCache, CoverArtCacheEntry } from "./CoverArtCache.js";

const DEFAULT_MAX_BYTES = 64 * 1024 * 1024;
// Charged per entry so that "no cover" entries cannot accumulate without bound.
const ENTRY_OVERHEAD_BYTES = 128;

type StoredEntry = {
	entry: CoverArtCacheEntry;
	bytes: number;
};

export class CoverArtCacheMemory implements CoverArtCache {
	private readonly maxBytes: number;
	// Iteration order is recency order, least recently used first.
	private readonly entries = new Map<string, StoredEntry>();
	private totalBytes = 0;

	constructor(options: { maxBytes?: number } = {}) {
		this.maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
	}

	get(key: string): CoverArtCacheEntry | undefined {
		const stored = this.entries.get(key);
		if (stored === undefined) {
			return undefined;
		}
		this.entries.delete(key);
		this.entries.set(key, stored);
		return stored.entry;
	}

	set(key: string, entry: CoverArtCacheEntry): void {
		this.remove(key);
		const bytes =
			ENTRY_OVERHEAD_BYTES +
			key.length * 2 +
			(entry.coverArt?.data.byteLength ?? 0);
		if (bytes > this.maxBytes) {
			return;
		}
		this.entries.set(key, { entry, bytes });
		this.totalBytes += bytes;
		for (const oldest of this.entries.keys()) {
			if (this.totalBytes <= this.maxBytes) {
				break;
			}
			this.remove(oldest);
		}
	}

	private remove(key: string): void {
		const stored = this.entries.get(key);
		if (stored === undefined) {
			return;
		}
		this.entries.delete(key);
		this.totalBytes -= stored.bytes;
	}
}
