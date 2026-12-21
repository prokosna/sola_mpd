import { describe, expect, it } from "vitest";

import { getSongTableCountText } from "./songTableCount";

describe("getSongTableCountText", () => {
	it("should format both counts with thousands separators", () => {
		expect(getSongTableCountText(1180, 1234, true)).toBe(
			"Showing 1,180 of 1,234 songs",
		);
	});

	it("should show zero matches", () => {
		expect(getSongTableCountText(0, 50, true)).toBe("Showing 0 of 50 songs");
	});

	it("should return undefined when the global filter is not applied", () => {
		expect(getSongTableCountText(10, 10, false)).toBeUndefined();
	});

	it("should return undefined when the unfiltered count is unknown", () => {
		expect(getSongTableCountText(10, undefined, true)).toBeUndefined();
	});

	it("should return undefined when there are no songs to filter", () => {
		expect(getSongTableCountText(0, 0, true)).toBeUndefined();
	});
});
