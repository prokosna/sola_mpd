import { atom, createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { atomLoadState } from "./atomLoadState";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("atomLoadState", () => {
	it("returns settled immediately when the base atom holds a non-promise value", () => {
		const baseAtom = atom<Promise<string> | string>("songs");
		const loadStateAtom = atomLoadState(() => baseAtom);
		const store = createStore();

		expect(store.get(loadStateAtom)).toBe("settled");
	});

	it("transitions from loading to settled when the promise resolves", async () => {
		let resolvePromise: (value: string) => void = () => {};
		const baseAtom = atom(
			() =>
				new Promise<string>((resolve) => {
					resolvePromise = resolve;
				}),
		);
		const loadStateAtom = atomLoadState(() => baseAtom);
		const store = createStore();
		store.sub(loadStateAtom, () => {});

		expect(store.get(loadStateAtom)).toBe("loading");

		resolvePromise("songs");
		await flush();

		expect(store.get(loadStateAtom)).toBe("settled");
	});

	it("transitions from loading to error without an unhandled rejection when the promise rejects", async () => {
		let rejectPromise: (reason?: unknown) => void = () => {};
		const baseAtom = atom(
			() =>
				new Promise<string>((_resolve, reject) => {
					rejectPromise = reject;
				}),
		);
		const loadStateAtom = atomLoadState(() => baseAtom);
		const store = createStore();
		store.sub(loadStateAtom, () => {});

		expect(store.get(loadStateAtom)).toBe("loading");

		rejectPromise(new Error("timed out"));
		await flush();

		expect(store.get(loadStateAtom)).toBe("error");
	});

	it("returns to loading and settles again when the base atom produces a new promise", async () => {
		const modeAtom = atom<"fail" | "ok">("fail");
		const baseAtom = atom(async (get) => {
			if (get(modeAtom) === "fail") {
				throw new Error("invalid regex");
			}
			return ["song.flac"];
		});
		const loadStateAtom = atomLoadState(() => baseAtom);
		const store = createStore();
		store.sub(loadStateAtom, () => {});

		expect(store.get(loadStateAtom)).toBe("loading");
		await flush();
		expect(store.get(loadStateAtom)).toBe("error");

		store.set(modeAtom, "ok");
		expect(store.get(loadStateAtom)).toBe("loading");
		await flush();
		expect(store.get(loadStateAtom)).toBe("settled");
	});

	it("does not invoke the getter until the load-state atom is read", () => {
		const getBaseAtom = vi.fn(() => atom("songs"));
		const loadStateAtom = atomLoadState(getBaseAtom);

		expect(getBaseAtom).not.toHaveBeenCalled();

		const store = createStore();
		expect(store.get(loadStateAtom)).toBe("settled");
		expect(getBaseAtom).toHaveBeenCalledTimes(1);
	});
});
