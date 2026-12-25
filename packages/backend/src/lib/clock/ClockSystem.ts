import { setTimeout } from "node:timers/promises";
import type { Clock } from "./Clock.js";

export class ClockSystem implements Clock {
	now(): number {
		return Date.now();
	}

	sleep(ms: number): Promise<void> {
		return setTimeout(ms);
	}
}
