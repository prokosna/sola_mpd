import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../../lib/jotai/atomLoadState";
import { browserFiltersAtom } from "./browserFiltersAtom";
import { browserSongsAsyncAtom } from "./browserSongsAtom";

export const isBrowserLoadingAtom = atom(true);

const browserSongsLoadStateAtom = atomLoadState(() => browserSongsAsyncAtom);

export const syncBrowserLoadingEffectAtom = atomEffect((get, set) => {
	get(browserFiltersAtom);
	const loadState = get(browserSongsLoadStateAtom);
	if (loadState === "error") {
		set(isBrowserLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isBrowserLoadingAtom, true);
	}
});
