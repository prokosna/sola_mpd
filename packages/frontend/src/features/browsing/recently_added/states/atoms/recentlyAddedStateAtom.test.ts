import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoadError } from "../../../../error_notification/types/LoadError";
import { recentlyAddedStateAtom } from "./recentlyAddedStateAtom";
import { recentlyAddedStateRepositoryAtom } from "./recentlyAddedStateRepositoryAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("recentlyAddedStateAtom", () => {
	const raised: unknown[] = [];

	beforeEach(() => {
		raised.length = 0;
		vi.spyOn(Promise, "reject").mockImplementation((reason) => {
			raised.push(reason);
			return new Promise<never>(() => {});
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("wraps fetch failures in LoadError", async () => {
		const cause = new Error("transport failed");
		const store = createStore();
		store.set(recentlyAddedStateRepositoryAtom, {
			fetch: async () => {
				throw cause;
			},
			save: () => Promise.resolve(),
		});
		store.sub(recentlyAddedStateAtom, () => {});

		await flush();

		expect(raised).toHaveLength(1);
		expect(raised[0]).toBeInstanceOf(LoadError);
		expect((raised[0] as LoadError).title).toBe(
			"Could not load Recently Added settings",
		);
		expect((raised[0] as LoadError).cause).toBe(cause);
	});
});
