import { displayDuration } from "@sola_mpd/shared/src/utils/stringUtils.js";

export function formatPlayerDuration(seconds?: number): string {
	return seconds === undefined ? "--:--" : displayDuration(seconds);
}

export function formatPlayerDurationLabels(
	elapsed?: number,
	duration?: number,
): { elapsed: string; total: string | undefined } {
	// Playing without a duration means a stream; there is no total to show.
	const isEndless = elapsed !== undefined && !isSeekable(duration);
	return {
		elapsed: formatPlayerDuration(elapsed),
		total: isEndless ? undefined : formatPlayerDuration(duration),
	};
}

export function getElapsedTimePercentage(
	elapsed?: number,
	duration?: number,
): number {
	if (duration === undefined || elapsed === undefined || duration === 0) {
		return -1;
	}
	return (elapsed / duration) * 100;
}

export function getElapsedFromPercentage(
	percentage: number,
	duration?: number,
): number | undefined {
	if (duration === undefined || duration === 0) {
		return undefined;
	}
	return (percentage / 100) * duration;
}

export function isSeekable(duration?: number): duration is number {
	return duration !== undefined && duration > 0;
}
