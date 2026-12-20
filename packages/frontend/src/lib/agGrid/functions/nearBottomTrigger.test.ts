import { describe, expect, it } from "vitest";

import {
	isNearBottom,
	isSwipeUp,
	isThrottleElapsed,
	TOUCH_SWIPE_UP_THRESHOLD_PX,
} from "./nearBottomTrigger";

describe("isNearBottom", () => {
	it("is false for an empty list", () => {
		expect(isNearBottom(0, 0, 5)).toBe(false);
	});

	it("is true when the last displayed row is within the threshold", () => {
		expect(isNearBottom(100, 95, 5)).toBe(true);
		expect(isNearBottom(100, 99, 5)).toBe(true);
	});

	it("is false when further than the threshold from the end", () => {
		expect(isNearBottom(100, 94, 5)).toBe(false);
	});

	it("is true for a list shorter than the threshold", () => {
		expect(isNearBottom(3, 2, 5)).toBe(true);
	});

	it("is false before any row is rendered", () => {
		expect(isNearBottom(3, -1, 5)).toBe(false);
	});
});

describe("isThrottleElapsed", () => {
	it("allows the first trigger", () => {
		expect(isThrottleElapsed(0, undefined)).toBe(true);
	});

	it("blocks within the interval and allows at its end", () => {
		expect(isThrottleElapsed(1999, 1000, 1000)).toBe(false);
		expect(isThrottleElapsed(2000, 1000, 1000)).toBe(true);
	});
});

describe("isSwipeUp", () => {
	it("requires the finger to move up past the threshold", () => {
		expect(isSwipeUp(200, 200 - TOUCH_SWIPE_UP_THRESHOLD_PX)).toBe(false);
		expect(isSwipeUp(200, 200 - TOUCH_SWIPE_UP_THRESHOLD_PX - 1)).toBe(true);
	});

	it("ignores downward movement", () => {
		expect(isSwipeUp(200, 300)).toBe(false);
	});
});
