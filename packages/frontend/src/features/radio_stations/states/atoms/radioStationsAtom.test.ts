import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RadioStationService } from "../../services/RadioStationService";
import { radioStationServiceAtom } from "./radioStationServiceAtom";
import { radioStationsAtom } from "./radioStationsAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const raised: unknown[] = [];

beforeEach(() => {
	raised.length = 0;
	// Intercepted: a real unhandled rejection fails the test run.
	vi.spyOn(Promise, "reject").mockImplementation((reason) => {
		raised.push(reason);
		return new Promise<never>(() => {});
	});
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("radioStationsAtom", () => {
	it("raises a failed load for its notification", async () => {
		const store = createStore();
		store.set(radioStationServiceAtom, {
			list: async () => {
				throw new Error("offline");
			},
		} as Partial<RadioStationService> as RadioStationService);
		store.sub(radioStationsAtom, () => {});

		await flush();

		expect(store.get(radioStationsAtom)).toBeUndefined();
		expect(raised).toEqual([
			expect.objectContaining({
				name: "LoadError",
				title: "Could not load radio stations",
				notificationId: "radio-stations-load-error",
				message: "offline",
			}),
		]);
	});
});
