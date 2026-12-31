import { AdvancedSearchCommand_SimilarityType } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { describe, expect, it } from "vitest";

import { parseNumericEnum } from "./parseNumericEnum";

describe("parseNumericEnum", () => {
	it("returns valid numeric enum values", () => {
		expect(
			parseNumericEnum(
				AdvancedSearchCommand_SimilarityType.MERT,
				AdvancedSearchCommand_SimilarityType,
				AdvancedSearchCommand_SimilarityType.MUQ,
			),
		).toBe(AdvancedSearchCommand_SimilarityType.MERT);
	});

	it("returns the fallback for non-numeric or out-of-range values", () => {
		for (const input of [undefined, null, "MUQ", "1", 1.5, -1, 999]) {
			expect(
				parseNumericEnum(
					input,
					AdvancedSearchCommand_SimilarityType,
					AdvancedSearchCommand_SimilarityType.MUQ,
				),
			).toBe(AdvancedSearchCommand_SimilarityType.MUQ);
		}
	});
});
