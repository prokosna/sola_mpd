export type Loaded<V> = {
	value: V;
	/** Unset: the value does not expire. */
	maxAgeMs?: number;
};

export interface LoadingCache<V> {
	/**
	 * The cached value of the key, or what `load` yields. Concurrent calls for a
	 * key share one load. A rejected load is not cached and rejects every waiter.
	 * An expired entry is loaded again. A value too large to keep is returned.
	 */
	getOrLoad: (key: string, load: () => Promise<Loaded<V>>) => Promise<V>;
}
