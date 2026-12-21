import { useCallback, useEffect, useRef } from "react";

const DEFAULT_DELAY_MS = 500;

/** Delays `apply` while the value keeps changing; `flush` and `applyNow` apply it immediately. */
export function useDebouncedApply(
	apply: (value: string) => void,
	delayMs = DEFAULT_DELAY_MS,
) {
	const applyRef = useRef(apply);
	applyRef.current = apply;
	const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
	const pendingRef = useRef<string>(undefined);

	const applyNow = useCallback((value: string) => {
		clearTimeout(timeoutRef.current);
		timeoutRef.current = undefined;
		pendingRef.current = undefined;
		applyRef.current(value);
	}, []);

	const flush = useCallback(() => {
		const pending = pendingRef.current;
		if (pending !== undefined) {
			applyNow(pending);
		}
	}, [applyNow]);

	const schedule = useCallback(
		(value: string) => {
			clearTimeout(timeoutRef.current);
			pendingRef.current = value;
			timeoutRef.current = setTimeout(() => applyNow(value), delayMs);
		},
		[applyNow, delayMs],
	);

	useEffect(() => flush, [flush]);

	return { schedule, flush, applyNow };
}
