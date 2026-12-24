import { describe, expect, it } from "vitest";

import {
	formatPlayerDuration,
	formatPlayerDurationLabels,
	getElapsedFromPercentage,
	getElapsedTimePercentage,
	isSeekable,
} from "./playerDisplay";

describe("playerDisplay", () => {
	describe("formatPlayerDuration", () => {
		it("should render a placeholder when duration is undefined", () => {
			expect(formatPlayerDuration(undefined)).toBe("--:--");
		});

		it("should format defined seconds including zero", () => {
			expect(formatPlayerDuration(0)).toBe("0:00");
			expect(formatPlayerDuration(200)).toBe("3:20");
		});
	});

	describe("formatPlayerDurationLabels", () => {
		it("should show elapsed and total for a song", () => {
			expect(formatPlayerDurationLabels(5, 200)).toEqual({
				elapsed: "0:05",
				total: "3:20",
			});
		});

		it.each([undefined, 0])("should omit the total when it is %s", (total) => {
			expect(formatPlayerDurationLabels(5, total)).toEqual({
				elapsed: "0:05",
				total: undefined,
			});
		});

		it("should keep both placeholders when nothing is playing", () => {
			expect(formatPlayerDurationLabels(undefined, undefined)).toEqual({
				elapsed: "--:--",
				total: "--:--",
			});
		});
	});

	describe("getElapsedTimePercentage", () => {
		it("should return percentage of elapsed time", () => {
			expect(getElapsedTimePercentage(50, 200)).toBe(25);
		});

		it("should return 100 when elapsed equals duration", () => {
			expect(getElapsedTimePercentage(100, 100)).toBe(100);
		});

		it("should return 0 when elapsed is 0", () => {
			expect(getElapsedTimePercentage(0, 100)).toBe(0);
		});

		it("should return -1 when duration is undefined", () => {
			expect(getElapsedTimePercentage(50, undefined)).toBe(-1);
		});

		it("should return -1 when elapsed is undefined", () => {
			expect(getElapsedTimePercentage(undefined, 100)).toBe(-1);
		});

		it("should return -1 when duration is 0", () => {
			expect(getElapsedTimePercentage(50, 0)).toBe(-1);
		});

		it("should return -1 when both are undefined", () => {
			expect(getElapsedTimePercentage(undefined, undefined)).toBe(-1);
		});
	});

	describe("getElapsedFromPercentage", () => {
		it("should convert a percentage to seconds", () => {
			expect(getElapsedFromPercentage(25, 200)).toBe(50);
		});

		it("should return undefined without a usable duration", () => {
			expect(getElapsedFromPercentage(25, undefined)).toBeUndefined();
			expect(getElapsedFromPercentage(25, 0)).toBeUndefined();
		});
	});

	describe("isSeekable", () => {
		it("should be true only for a positive duration", () => {
			expect(isSeekable(200)).toBe(true);
			expect(isSeekable(0)).toBe(false);
			expect(isSeekable(undefined)).toBe(false);
		});
	});
});
