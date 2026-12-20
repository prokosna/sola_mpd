import type { BodyScrollEvent } from "ag-grid-community";
import type { AgGridReact } from "ag-grid-react";
import { type RefObject, useCallback, useEffect, useRef } from "react";

import {
	isNearBottom,
	isSwipeUp,
	isThrottleElapsed,
} from "../functions/nearBottomTrigger";

/**
 * Fires `onNearBottom` when the user scrolls near the end of the grid, and
 * also when they wheel or swipe toward the end of a list that is too short to
 * scroll, where ag-grid emits no scroll event. Returns the `onBodyScroll`
 * handler for the grid.
 */
export function useAgGridNearBottomTrigger(
	containerRef: RefObject<HTMLElement | null>,
	gridRef: RefObject<AgGridReact | null>,
	onNearBottom: (() => void) | undefined,
	threshold: number,
): (event: BodyScrollEvent) => void {
	// Shared by every trigger: one gesture near the end often produces a wheel
	// event and a body scroll together.
	const lastFiredAtRef = useRef<number | undefined>(undefined);
	const fireThrottled = useCallback(() => {
		if (onNearBottom === undefined) {
			return;
		}
		const now = Date.now();
		if (!isThrottleElapsed(now, lastFiredAtRef.current)) {
			return;
		}
		lastFiredAtRef.current = now;
		onNearBottom();
	}, [onNearBottom]);

	useEffect(() => {
		const container = containerRef.current;
		if (onNearBottom === undefined || container === null) {
			return;
		}

		let touchStartY: number | undefined;

		const isNearBottomNow = () => {
			const api = gridRef.current?.api;
			return (
				api !== undefined &&
				isNearBottom(
					api.getDisplayedRowCount(),
					api.getLastDisplayedRowIndex(),
					threshold,
				)
			);
		};
		const onWheel = (event: WheelEvent) => {
			if (event.deltaY > 0 && isNearBottomNow()) {
				fireThrottled();
			}
		};
		const onTouchStart = (event: TouchEvent) => {
			touchStartY = event.touches[0]?.clientY;
		};
		const onTouchMove = (event: TouchEvent) => {
			const currentY = event.touches[0]?.clientY;
			if (
				touchStartY === undefined ||
				currentY === undefined ||
				!isSwipeUp(touchStartY, currentY) ||
				!isNearBottomNow()
			) {
				return;
			}
			touchStartY = undefined;
			fireThrottled();
		};

		container.addEventListener("wheel", onWheel, { passive: true });
		container.addEventListener("touchstart", onTouchStart, { passive: true });
		container.addEventListener("touchmove", onTouchMove, { passive: true });
		return () => {
			container.removeEventListener("wheel", onWheel);
			container.removeEventListener("touchstart", onTouchStart);
			container.removeEventListener("touchmove", onTouchMove);
		};
	}, [containerRef, gridRef, onNearBottom, threshold, fireThrottled]);

	return useCallback(
		(event: BodyScrollEvent) => {
			if (onNearBottom === undefined || event.direction !== "vertical") {
				return;
			}
			if (
				isNearBottom(
					event.api.getDisplayedRowCount(),
					event.api.getLastDisplayedRowIndex(),
					threshold,
				)
			) {
				fireThrottled();
			}
		},
		[onNearBottom, threshold, fireThrottled],
	);
}
