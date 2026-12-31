import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../../lib/jotai/atomLoadState";
import { mpdCapabilitiesAtom } from "../../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { recentlyAddedFiltersAtom } from "./recentlyAddedFiltersAtom";
import { recentlyAddedSongsAsyncAtom } from "./recentlyAddedSongsAtom";

export const isRecentlyAddedLoadingAtom = atom(true);

const recentlyAddedSongsLoadStateAtom = atomLoadState(
	() => recentlyAddedSongsAsyncAtom,
);

const raiseRecentlyAddedLoadingEffectAtom = atomEffect((get, set) => {
	get(recentlyAddedFiltersAtom);
	set(isRecentlyAddedLoadingAtom, true);
});

const clearRecentlyAddedLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(mpdCapabilitiesAtom)?.isMpd024OrLater !== false) {
		return;
	}
	if (get(recentlyAddedSongsLoadStateAtom) === "error") {
		set(isRecentlyAddedLoadingAtom, false);
	}
});

export const syncRecentlyAddedLoadingEffectAtom = atomEffect((get) => {
	get(raiseRecentlyAddedLoadingEffectAtom);
	get(clearRecentlyAddedLoadingOnErrorEffectAtom);
});
