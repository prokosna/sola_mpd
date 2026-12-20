import { renderHook } from "@testing-library/react";
import type { AgGridReact } from "ag-grid-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAgGridNearBottomTrigger } from "./useAgGridNearBottomTrigger";

function createGridRef(total: number, lastIndex: number) {
	return {
		current: {
			api: {
				getDisplayedRowCount: () => total,
				getLastDisplayedRowIndex: () => lastIndex,
			},
		},
	} as unknown as { current: AgGridReact };
}

function touch(container: HTMLElement, type: string, clientY: number) {
	const event = new Event(type, { bubbles: true });
	Object.defineProperty(event, "touches", { value: [{ clientY }] });
	container.dispatchEvent(event);
}

describe("useAgGridNearBottomTrigger", () => {
	let container: HTMLDivElement;

	beforeEach(() => {
		vi.useFakeTimers();
		container = document.createElement("div");
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("fires on a downward wheel near the bottom, throttled", () => {
		const onNearBottom = vi.fn();
		renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(3, 2),
				onNearBottom,
				5,
			),
		);

		container.dispatchEvent(new WheelEvent("wheel", { deltaY: 10 }));
		container.dispatchEvent(new WheelEvent("wheel", { deltaY: 10 }));
		expect(onNearBottom).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(1000);
		container.dispatchEvent(new WheelEvent("wheel", { deltaY: 10 }));
		expect(onNearBottom).toHaveBeenCalledTimes(2);
	});

	it("ignores upward wheel and wheel away from the bottom", () => {
		const onNearBottom = vi.fn();
		const { rerender } = renderHook(
			({ lastIndex }) =>
				useAgGridNearBottomTrigger(
					{ current: container },
					createGridRef(100, lastIndex),
					onNearBottom,
					5,
				),
			{ initialProps: { lastIndex: 99 } },
		);
		container.dispatchEvent(new WheelEvent("wheel", { deltaY: -10 }));
		expect(onNearBottom).not.toHaveBeenCalled();

		rerender({ lastIndex: 10 });
		container.dispatchEvent(new WheelEvent("wheel", { deltaY: 10 }));
		expect(onNearBottom).not.toHaveBeenCalled();
	});

	it("fires once per upward swipe past the threshold", () => {
		const onNearBottom = vi.fn();
		renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(3, 2),
				onNearBottom,
				5,
			),
		);

		touch(container, "touchstart", 300);
		touch(container, "touchmove", 290);
		expect(onNearBottom).not.toHaveBeenCalled();
		touch(container, "touchmove", 200);
		touch(container, "touchmove", 100);
		expect(onNearBottom).toHaveBeenCalledTimes(1);
	});

	it("registers no listeners without a callback and removes them on unmount", () => {
		const add = vi.spyOn(container, "addEventListener");
		const remove = vi.spyOn(container, "removeEventListener");

		renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(3, 2),
				undefined,
				5,
			),
		);
		expect(add).not.toHaveBeenCalled();

		const onNearBottom = vi.fn();
		const { unmount } = renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(3, 2),
				onNearBottom,
				5,
			),
		);
		expect(add).toHaveBeenCalledTimes(3);
		unmount();
		expect(remove).toHaveBeenCalledTimes(3);
	});

	it("returns an onBodyScroll handler that fires only for vertical scrolls near the bottom", () => {
		const onNearBottom = vi.fn();
		const { result } = renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(3, 2),
				onNearBottom,
				5,
			),
		);
		const api = {
			getDisplayedRowCount: () => 100,
			getLastDisplayedRowIndex: () => 98,
		};
		result.current({ direction: "horizontal", api } as never);
		expect(onNearBottom).not.toHaveBeenCalled();
		result.current({ direction: "vertical", api } as never);
		expect(onNearBottom).toHaveBeenCalledTimes(1);
	});

	it("shares one throttle between wheel and body scroll", () => {
		const onNearBottom = vi.fn();
		const { result } = renderHook(() =>
			useAgGridNearBottomTrigger(
				{ current: container },
				createGridRef(100, 98),
				onNearBottom,
				5,
			),
		);
		const api = {
			getDisplayedRowCount: () => 100,
			getLastDisplayedRowIndex: () => 98,
		};

		container.dispatchEvent(new WheelEvent("wheel", { deltaY: 10 }));
		result.current({ direction: "vertical", api } as never);
		expect(onNearBottom).toHaveBeenCalledTimes(1);

		vi.advanceTimersByTime(1000);
		result.current({ direction: "vertical", api } as never);
		expect(onNearBottom).toHaveBeenCalledTimes(2);
	});
});
