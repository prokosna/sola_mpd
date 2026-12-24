import { describe, expect, it } from "vitest";
import { CoverArtCacheMemory } from "./CoverArtCacheMemory.js";

const entry = (size: number) => ({
	coverArt: { data: new Uint8Array(size), mimeType: "image/jpeg" },
});

describe("CoverArtCacheMemory", () => {
	it("returns stored hits and known-missing entries", () => {
		const cache = new CoverArtCacheMemory();
		const hit = entry(10);
		cache.set("hit", hit);
		cache.set("missing", {});

		expect(cache.get("hit")).toBe(hit);
		expect(cache.get("missing")).toEqual({});
		expect(cache.get("unknown")).toBeUndefined();
	});

	it("evicts the least recently used entry beyond the byte limit", () => {
		const cache = new CoverArtCacheMemory({ maxBytes: 2500 });
		cache.set("a", entry(1000));
		cache.set("b", entry(1000));
		cache.get("a");
		cache.set("c", entry(1000));

		expect(cache.get("a")).toBeDefined();
		expect(cache.get("b")).toBeUndefined();
		expect(cache.get("c")).toBeDefined();
	});

	it("bounds known-missing entries too", () => {
		const cache = new CoverArtCacheMemory({ maxBytes: 300 });
		cache.set("a", {});
		cache.set("b", {});
		cache.set("c", {});

		expect(cache.get("a")).toBeUndefined();
		expect(cache.get("c")).toBeDefined();
	});

	it("does not store an entry larger than the limit", () => {
		const cache = new CoverArtCacheMemory({ maxBytes: 1000 });
		cache.set("small", entry(10));
		cache.set("huge", entry(2000));

		expect(cache.get("huge")).toBeUndefined();
		expect(cache.get("small")).toBeDefined();
	});

	it("does not count a replaced entry twice", () => {
		const cache = new CoverArtCacheMemory({ maxBytes: 2500 });
		cache.set("a", entry(1000));
		cache.set("b", entry(1000));
		cache.set("b", entry(1000));

		expect(cache.get("a")).toBeDefined();
	});
});
