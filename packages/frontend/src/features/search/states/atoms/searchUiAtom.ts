import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { searchSongsAsyncAtom } from "./searchSongsAtom";

export const isSearchLoadingAtom = atom(true);

const searchSongsLoadStateAtom = atomLoadState(() => searchSongsAsyncAtom);

export const syncSearchLoadingEffectAtom = atomEffect((get, set) => {
	if (get(searchSongsLoadStateAtom) === "error") {
		set(isSearchLoadingAtom, false);
	}
});
