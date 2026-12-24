import { create } from "@bufbuild/protobuf";
import { AdvancedSearchResponseSchema } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { describe, expect, it } from "vitest";
import { parseTextToMusicSearchResponse } from "./textToMusicSearch";

describe("parseTextToMusicSearchResponse", () => {
	it("returns an error response as a result", () => {
		const res = create(AdvancedSearchResponseSchema, {
			command: { case: "error", value: "boom" },
		});
		expect(parseTextToMusicSearchResponse(res)).toEqual({
			kind: "error",
			message: "boom",
		});
	});

	it("returns no songs when the list is missing", () => {
		const res = create(AdvancedSearchResponseSchema, {
			command: { case: "textToMusicSearch", value: {} },
		});
		expect(parseTextToMusicSearchResponse(res)).toEqual({
			kind: "songs",
			songs: [],
		});
	});

	it("throws on another response case", () => {
		const res = create(AdvancedSearchResponseSchema, {});
		expect(() => parseTextToMusicSearchResponse(res)).toThrow(
			"Invalid AdvancedSearch response",
		);
	});
});
