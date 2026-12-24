import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";
import { convertBrowserFiltersToConditions } from "./browserSongs";

describe("convertBrowserFiltersToConditions", () => {
	it("skips filters without a selection", () => {
		const conditions = convertBrowserFiltersToConditions([
			{ tag: Song_MetadataTag.ARTIST, selectedValues: [] },
			{ tag: Song_MetadataTag.ALBUM, selectedValues: ["x"] },
		]);
		expect(conditions.map((c) => c.tag)).toEqual([Song_MetadataTag.ALBUM]);
	});
});
