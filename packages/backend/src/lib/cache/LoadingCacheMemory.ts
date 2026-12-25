import type { Clock } from "../clock/Clock.js";
import type { Loaded, LoadingCache } from "./LoadingCache.js";

// Charged per entry so that empty values cannot accumulate without bound.
const ENTRY_OVERHEAD_BYTES = 128;

type StoredEntry<V> = {
	value: V;
	bytes: number;
	expiresAt: number;
};

/** Byte-bounded, evicting the least recently used entry first. */
export class LoadingCacheMemory<V> implements LoadingCache<V> {
	// Iteration order is recency order, least recently used first.
	private readonly entries = new Map<string, StoredEntry<V>>();
	private readonly pending = new Map<string, Promise<V>>();
	private totalBytes = 0;

	constructor(
		private readonly options: {
			maxBytes: number;
			sizeOf: (value: V) => number;
			clock: Clock;
		},
	) {}

	getOrLoad(key: string, load: () => Promise<Loaded<V>>): Promise<V> {
		const entry = this.read(key);
		if (entry !== undefined) {
			return Promise.resolve(entry.value);
		}
		let pending = this.pending.get(key);
		if (pending === undefined) {
			pending = this.load(key, load);
			this.pending.set(key, pending);
		}
		return pending;
	}

	private async load(key: string, load: () => Promise<Loaded<V>>): Promise<V> {
		try {
			// Deferred, so that a synchronous throw cannot settle before the caller
			// has registered this load as pending.
			const loaded = await Promise.resolve().then(load);
			this.store(key, loaded);
			return loaded.value;
		} finally {
			this.pending.delete(key);
		}
	}

	private read(key: string): StoredEntry<V> | undefined {
		const entry = this.entries.get(key);
		if (entry === undefined) {
			return undefined;
		}
		if (this.options.clock.now() >= entry.expiresAt) {
			this.remove(key);
			return undefined;
		}
		this.entries.delete(key);
		this.entries.set(key, entry);
		return entry;
	}

	private store(key: string, { value, maxAgeMs }: Loaded<V>): void {
		this.remove(key);
		const bytes =
			ENTRY_OVERHEAD_BYTES + key.length * 2 + this.options.sizeOf(value);
		if (bytes > this.options.maxBytes) {
			return;
		}
		const expiresAt =
			maxAgeMs === undefined
				? Number.POSITIVE_INFINITY
				: this.options.clock.now() + maxAgeMs;
		this.entries.set(key, { value, bytes, expiresAt });
		this.totalBytes += bytes;
		for (const oldest of this.entries.keys()) {
			if (this.totalBytes <= this.options.maxBytes) {
				break;
			}
			this.remove(oldest);
		}
	}

	private remove(key: string): void {
		const entry = this.entries.get(key);
		if (entry === undefined) {
			return;
		}
		this.entries.delete(key);
		this.totalBytes -= entry.bytes;
	}
}
