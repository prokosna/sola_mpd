import { describe, expect, it } from "vitest";
import {
	albumNameKey,
	albumRefKey,
	searchableAlbumName,
	taggedAlbumRefs,
	webLookupMaxAgeMs,
} from "./webCoverArtRules.js";

describe("webCoverArtRules", () => {
	it("keeps hits for 7 days and misses for 24 hours", () => {
		expect(webLookupMaxAgeMs(true)).toBe(7 * 86_400_000);
		expect(webLookupMaxAgeMs(false)).toBe(86_400_000);
	});

	it("asks for the release before the release group", () => {
		expect(
			taggedAlbumRefs({ releaseId: "r", releaseGroupId: "g", artists: [] }),
		).toEqual([
			{ kind: "release", id: "r" },
			{ kind: "release-group", id: "g" },
		]);
		expect(taggedAlbumRefs({ artists: [] })).toEqual([]);
	});

	it("searches by name only with an album and a real artist", () => {
		expect(searchableAlbumName({ album: "x", artists: ["a"] })).toEqual({
			album: "x",
			artists: ["a"],
		});
		expect(searchableAlbumName({ artists: ["a"] })).toBeUndefined();
		expect(
			searchableAlbumName({ album: "x", artists: ["VA"] }),
		).toBeUndefined();
	});

	it("keys equal lookups equally and different ones apart", () => {
		expect(albumRefKey({ kind: "release", id: "a" })).not.toBe(
			albumRefKey({ kind: "release-group", id: "a" }),
		);
		expect(albumNameKey({ album: "a", artists: ["b", "c"] })).not.toBe(
			albumNameKey({ album: "a", artists: ["b c"] }),
		);
	});
});
