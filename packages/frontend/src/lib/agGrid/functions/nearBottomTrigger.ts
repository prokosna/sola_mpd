export const NEAR_BOTTOM_TRIGGER_INTERVAL_MS = 1000;
export const TOUCH_SWIPE_UP_THRESHOLD_PX = 24;

export function isNearBottom(
	total: number,
	lastDisplayedRowIndex: number,
	threshold: number,
): boolean {
	// ag-grid reports -1 before any row is rendered.
	return (
		total > 0 &&
		lastDisplayedRowIndex >= 0 &&
		lastDisplayedRowIndex >= total - threshold
	);
}

export function isThrottleElapsed(
	now: number,
	lastFiredAt: number | undefined,
	intervalMs: number = NEAR_BOTTOM_TRIGGER_INTERVAL_MS,
): boolean {
	return lastFiredAt === undefined || now - lastFiredAt >= intervalMs;
}

export function isSwipeUp(startY: number, currentY: number): boolean {
	return startY - currentY > TOUCH_SWIPE_UP_THRESHOLD_PX;
}
