import { describe, expect, it, vi } from "vitest";
import { createFakeClock } from "../clock/fakeClock.js";
import { LoadingCacheMemory } from "./LoadingCacheMemory.js";

type Value = Uint8Array | undefined;

function setup(maxBytes = 1_000_000) {
	const { clock, advance } = createFakeClock();
	const cache = new LoadingCacheMemory<Value>({
		maxBytes,
		sizeOf: (value) => value?.byteLength ?? 0,
		clock,
	});
	const loader = (size?: number, maxAgeMs?: number) =>
		vi.fn(async () => ({
			value: size === undefined ? undefined : new Uint8Array(size),
			maxAgeMs,
		}));
	/** True when the key was cached; loads it otherwise. */
	const isCached = async (key: string) => {
		const load = loader(1);
		await cache.getOrLoad(key, load);
		return load.mock.calls.length === 0;
	};
	return { cache, advance, loader, isCached };
}

describe("LoadingCacheMemory", () => {
	it.each([
		["a value", 10],
		["an absent value", undefined],
	])("loads %s once", async (_label, size) => {
		const { cache, loader } = setup();
		const load = loader(size);

		const first = await cache.getOrLoad("a", load);
		await expect(cache.getOrLoad("a", load)).resolves.toBe(first);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("shares one load between concurrent calls", async () => {
		const { cache, loader } = setup();
		const load = loader(10);

		const [first, second] = await Promise.all([
			cache.getOrLoad("a", load),
			cache.getOrLoad("a", load),
		]);

		expect(first).toBe(second);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it.each([
		[
			"rejects",
			async () => {
				throw new Error("boom");
			},
		],
		[
			"throws",
			() => {
				throw new Error("boom");
			},
		],
	])(
		"rejects every waiter and caches nothing when a load %s",
		async (_label, load) => {
			const { cache, isCached } = setup();

			const results = await Promise.allSettled([
				cache.getOrLoad("a", load),
				cache.getOrLoad("a", load),
			]);

			expect(results.map((result) => result.status)).toEqual([
				"rejected",
				"rejected",
			]);
			await expect(isCached("a")).resolves.toBe(false);
		},
	);

	it("loads an expired entry again", async () => {
		const { cache, advance, loader } = setup();
		const load = loader(1, 1000);

		await cache.getOrLoad("a", load);
		await advance(999);
		await cache.getOrLoad("a", load);
		expect(load).toHaveBeenCalledTimes(1);

		await advance(1);
		await cache.getOrLoad("a", load);
		expect(load).toHaveBeenCalledTimes(2);
	});

	it("evicts the least recently used entry beyond the byte limit", async () => {
		const { cache, loader, isCached } = setup(2500);
		await cache.getOrLoad("a", loader(1000));
		await cache.getOrLoad("b", loader(1000));
		await cache.getOrLoad("a", loader(1000));
		await cache.getOrLoad("c", loader(1000));

		await expect(isCached("a")).resolves.toBe(true);
		await expect(isCached("c")).resolves.toBe(true);
		await expect(isCached("b")).resolves.toBe(false);
	});

	it("bounds absent values too", async () => {
		const { cache, loader, isCached } = setup(300);
		for (const key of ["a", "b", "c"]) {
			await cache.getOrLoad(key, loader());
		}

		await expect(isCached("c")).resolves.toBe(true);
		await expect(isCached("a")).resolves.toBe(false);
	});

	it("returns a value larger than the limit without keeping it", async () => {
		const { cache, loader, isCached } = setup(1000);
		await cache.getOrLoad("small", loader(10));

		await expect(cache.getOrLoad("huge", loader(2000))).resolves.toHaveLength(
			2000,
		);
		await expect(isCached("small")).resolves.toBe(true);
		await expect(isCached("huge")).resolves.toBe(false);
	});

	it("does not count a reloaded entry twice", async () => {
		const { cache, advance, loader, isCached } = setup(2500);
		await cache.getOrLoad("a", loader(1000));
		await cache.getOrLoad("b", loader(1000, 10));
		await advance(10);
		await cache.getOrLoad("b", loader(1000));

		await expect(isCached("a")).resolves.toBe(true);
	});
});
