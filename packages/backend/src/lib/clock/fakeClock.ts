import type { Clock } from "./Clock.js";

/** A clock that moves only when told to. */
export function createFakeClock() {
	let now = 0;
	let sleepers: { wakeAt: number; resolve: () => void }[] = [];
	const settle = async () => {
		for (let i = 0; i < 20; i++) {
			await Promise.resolve();
		}
	};
	const clock: Clock = {
		now: () => now,
		sleep: (ms) =>
			new Promise((resolve) => {
				sleepers.push({ wakeAt: now + ms, resolve });
			}),
	};
	const advance = async (ms: number) => {
		const target = now + ms;
		await settle();
		for (;;) {
			const next = sleepers
				.filter((sleeper) => sleeper.wakeAt <= target)
				.sort((a, b) => a.wakeAt - b.wakeAt)[0];
			if (next === undefined) {
				break;
			}
			sleepers = sleepers.filter((sleeper) => sleeper !== next);
			now = next.wakeAt;
			next.resolve();
			await settle();
		}
		now = target;
	};
	return { clock, advance };
}
