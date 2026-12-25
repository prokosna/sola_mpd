import { atom, createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { atomWithSync } from "./atomWithSync";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("atomWithSync", () => {
	const raised: unknown[] = [];

	beforeEach(() => {
		raised.length = 0;
		// Intercepted: a real unhandled rejection fails the test run.
		vi.spyOn(Promise, "reject").mockImplementation((reason) => {
			raised.push(reason);
			return new Promise<never>(() => {});
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	const setup = (
		options?: Parameters<typeof atomWithSync>[1],
		firstResult: "ok" | "fail" = "ok",
	) => {
		const resultAtom = atom<"ok" | "fail">(firstResult);
		const baseAtom = atom(async (get) => {
			if (get(resultAtom) === "fail") {
				throw new Error("timed out");
			}
			return "songs";
		});
		const syncAtom = atomWithSync(baseAtom, options);
		const store = createStore();
		store.sub(syncAtom, () => {});
		return { store, resultAtom, syncAtom };
	};

	it("returns the resolved value", async () => {
		const { store, syncAtom } = setup();

		await flush();

		expect(store.get(syncAtom)).toBe("songs");
	});

	it("keeps the previous value and re-raises the error when a reload fails", async () => {
		const { store, resultAtom, syncAtom } = setup();
		await flush();

		store.set(resultAtom, "fail");
		await flush();

		expect(store.get(syncAtom)).toBe("songs");
		expect(raised).toEqual([new Error("timed out")]);
	});

	it("raises what toError returns", async () => {
		const toError = (cause: unknown) => new Error("wrapped", { cause });
		const { store, resultAtom } = setup({ toError });
		await flush();

		store.set(resultAtom, "fail");
		await flush();

		expect(raised).toEqual([toError(new Error("timed out"))]);
	});

	it("becomes undefined after a failed reload with clearOnFailure", async () => {
		const { store, resultAtom, syncAtom } = setup({ clearOnFailure: true });
		await flush();

		store.set(resultAtom, "fail");
		await flush();

		expect(store.get(syncAtom)).toBeUndefined();
		expect(raised).toHaveLength(1);
	});

	it("updates again once a later load succeeds after a failure", async () => {
		const { store, resultAtom, syncAtom } = setup(
			{ clearOnFailure: true },
			"fail",
		);
		await flush();

		store.set(resultAtom, "ok");
		await flush();

		expect(store.get(syncAtom)).toBe("songs");
	});

	it("stays undefined without throwing when the first load fails", async () => {
		const { store, syncAtom } = setup(undefined, "fail");

		await flush();

		expect(store.get(syncAtom)).toBeUndefined();
		expect(raised).toEqual([new Error("timed out")]);
	});
});
