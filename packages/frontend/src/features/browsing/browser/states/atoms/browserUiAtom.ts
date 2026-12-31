import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../../lib/jotai/atomLoadState";
import { browserFiltersAtom } from "./browserFiltersAtom";
import { browserSongsAsyncAtom } from "./browserSongsAtom";

export const isBrowserLoadingAtom = atom(true);

const browserSongsLoadStateAtom = atomLoadState(() => browserSongsAsyncAtom);

const raiseBrowserLoadingEffectAtom = atomEffect((get, set) => {
	get(browserFiltersAtom);
	set(isBrowserLoadingAtom, true);
});

const clearBrowserLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(browserSongsLoadStateAtom) === "error") {
		set(isBrowserLoadingAtom, false);
	}
});

export const syncBrowserLoadingEffectAtom = atomEffect((get) => {
	get(raiseBrowserLoadingEffectAtom);
	get(clearBrowserLoadingOnErrorEffectAtom);
});
