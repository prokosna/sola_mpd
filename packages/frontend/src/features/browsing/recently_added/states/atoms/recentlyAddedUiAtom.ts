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

export const syncRecentlyAddedLoadingEffectAtom = atomEffect((get, set) => {
	get(recentlyAddedFiltersAtom);
	if (get(mpdCapabilitiesAtom)?.isMpd024OrLater !== false) {
		set(isRecentlyAddedLoadingAtom, true);
		return;
	}
	const loadState = get(recentlyAddedSongsLoadStateAtom);
	if (loadState === "error") {
		set(isRecentlyAddedLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isRecentlyAddedLoadingAtom, true);
	}
});
