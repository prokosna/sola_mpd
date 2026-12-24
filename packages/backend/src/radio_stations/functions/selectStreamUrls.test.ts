import { describe, expect, it } from "vitest";

import { selectStreamUrls } from "./selectStreamUrls.js";

describe("selectStreamUrls", () => {
	it("keeps normalized http(s) streams once each, in order", () => {
		expect(
			selectStreamUrls([
				"HTTP://Example.com:80/b",
				"https://example.com/a",
				"http://example.com/b",
			]),
		).toEqual(["http://example.com/b", "https://example.com/a"]);
	});

	it.each([
		["a relative path", "/a.flac"],
		["a local file", "file:///a.flac"],
		["another scheme", "mms://example.com/live"],
		["a nested playlist", "http://example.com/b.m3u"],
		["an oversized URL", `http://example.com/${"a".repeat(2048)}`],
	])("drops %s", (_, entry) => {
		expect(selectStreamUrls([entry])).toEqual([]);
	});
});
