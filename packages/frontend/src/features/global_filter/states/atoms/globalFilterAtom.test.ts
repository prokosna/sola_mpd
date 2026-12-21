import { createStore } from "jotai";
import { describe, expect, it } from "vitest";

import { setGlobalFilterExcludeTextActionAtom } from "../actions/setGlobalFilterExcludeTextActionAtom";
import { setGlobalFilterIncludeTextActionAtom } from "../actions/setGlobalFilterIncludeTextActionAtom";
import {
	globalFilterAtom,
	globalFilterExcludeTextAtom,
	globalFilterIncludeTermsAtom,
	isGlobalFilterActiveAtom,
} from "./globalFilterAtom";

describe("global filter atoms", () => {
	it("should be inactive without terms", () => {
		const store = createStore();
		expect(store.get(isGlobalFilterActiveAtom)).toBe(false);
		store.set(setGlobalFilterIncludeTextActionAtom, ' "" ');
		expect(store.get(isGlobalFilterActiveAtom)).toBe(false);
	});

	it("should be active for include-only and exclude-only filters", () => {
		const store = createStore();
		store.set(setGlobalFilterExcludeTextActionAtom, "Instrumental");
		expect(store.get(isGlobalFilterActiveAtom)).toBe(true);
		store.set(setGlobalFilterExcludeTextActionAtom, "");
		store.set(setGlobalFilterIncludeTextActionAtom, "abc");
		expect(store.get(isGlobalFilterActiveAtom)).toBe(true);
	});

	it("should keep the raw text and derive normalized terms", () => {
		const store = createStore();
		store.set(setGlobalFilterExcludeTextActionAtom, 'Café "Off Vocal"');
		expect(store.get(globalFilterExcludeTextAtom)).toBe('Café "Off Vocal"');
		expect(store.get(globalFilterAtom)).toEqual({
			includeTerms: [],
			excludeTerms: ["cafe", "off vocal"],
		});
	});

	it("should not recompute include terms when only the exclude text changes", () => {
		const store = createStore();
		store.set(setGlobalFilterIncludeTextActionAtom, "abc");
		const before = store.get(globalFilterIncludeTermsAtom);
		store.set(setGlobalFilterExcludeTextActionAtom, "x");
		expect(store.get(globalFilterIncludeTermsAtom)).toBe(before);
	});
});
