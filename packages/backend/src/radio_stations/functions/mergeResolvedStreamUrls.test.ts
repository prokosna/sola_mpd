import { describe, expect, it } from "vitest";

import { mergeResolvedStreamUrls } from "./mergeResolvedStreamUrls.js";

describe("mergeResolvedStreamUrls", () => {
	it("puts the current resolution first, then the rest of the stored ones", () => {
		expect(mergeResolvedStreamUrls(["a", "b", "c"], ["d", "b"])).toEqual([
			"d",
			"b",
			"a",
			"c",
		]);
	});

	it("drops the oldest beyond 16", () => {
		const stored = Array.from({ length: 16 }, (_, i) => `${i}`);

		const merged = mergeResolvedStreamUrls(stored, ["new"]);

		expect(merged).toEqual(["new", ...stored.slice(0, 15)]);
	});
});
