import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebouncedApply } from "./useDebouncedApply";

describe("useDebouncedApply", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("should apply only the last scheduled value after the delay", () => {
		const apply = vi.fn();
		const { result } = renderHook(() => useDebouncedApply(apply));

		result.current.schedule("a");
		result.current.schedule("ab");
		vi.advanceTimersByTime(499);
		expect(apply).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(apply).toHaveBeenCalledTimes(1);
		expect(apply).toHaveBeenCalledWith("ab");
	});

	it("should apply the pending value immediately on flush", () => {
		const apply = vi.fn();
		const { result } = renderHook(() => useDebouncedApply(apply));

		result.current.schedule("a");
		result.current.flush();
		expect(apply).toHaveBeenCalledWith("a");

		vi.advanceTimersByTime(500);
		expect(apply).toHaveBeenCalledTimes(1);
	});

	it("should do nothing on flush without a pending value", () => {
		const apply = vi.fn();
		const { result } = renderHook(() => useDebouncedApply(apply));

		result.current.flush();
		expect(apply).not.toHaveBeenCalled();
	});

	it("should drop the pending value when applying immediately", () => {
		const apply = vi.fn();
		const { result } = renderHook(() => useDebouncedApply(apply));

		result.current.schedule("a");
		result.current.applyNow("");
		result.current.flush();
		vi.advanceTimersByTime(500);

		expect(apply).toHaveBeenCalledTimes(1);
		expect(apply).toHaveBeenCalledWith("");
	});

	it("should flush the pending value on unmount", () => {
		const apply = vi.fn();
		const { result, unmount } = renderHook(() => useDebouncedApply(apply));

		result.current.schedule("a");
		unmount();
		expect(apply).toHaveBeenCalledWith("a");
	});
});
