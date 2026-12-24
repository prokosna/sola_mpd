import { create } from "@bufbuild/protobuf";
import { AdvancedSearchResponseSchema } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { describe, expect, it } from "vitest";
import { parseSimilaritySearchResponse } from "./similaritySearch";

describe("parseSimilaritySearchResponse", () => {
	it("returns an error response as a result", () => {
		const res = create(AdvancedSearchResponseSchema, {
			command: { case: "error", value: "boom" },
		});
		expect(parseSimilaritySearchResponse(res)).toEqual({
			kind: "error",
			message: "boom",
		});
	});

	it("returns no songs when the list is missing", () => {
		const res = create(AdvancedSearchResponseSchema, {
			command: { case: "similaritySearch", value: {} },
		});
		expect(parseSimilaritySearchResponse(res)).toEqual({
			kind: "songs",
			songs: [],
		});
	});

	it("throws on another response case", () => {
		const res = create(AdvancedSearchResponseSchema, {});
		expect(() => parseSimilaritySearchResponse(res)).toThrow(
			"Invalid AdvancedSearch response",
		);
	});
});
