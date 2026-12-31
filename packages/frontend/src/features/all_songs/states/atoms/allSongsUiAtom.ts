import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { allSongsAsyncAtom } from "./allSongsAtom";

export const isAllSongsLoadingAtom = atom(true);

const allSongsLoadStateAtom = atomLoadState(() => allSongsAsyncAtom);

const raiseAllSongsLoadingEffectAtom = atomEffect((get, set) => {
	get(mpdClientAtom);
	get(currentMpdProfileAtom);
	set(isAllSongsLoadingAtom, true);
});

const clearAllSongsLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(mpdCapabilitiesAtom)?.isMpd024OrLater !== false) {
		return;
	}
	if (get(allSongsLoadStateAtom) === "error") {
		set(isAllSongsLoadingAtom, false);
	}
});

export const syncAllSongsLoadingEffectAtom = atomEffect((get) => {
	get(raiseAllSongsLoadingEffectAtom);
	get(clearAllSongsLoadingOnErrorEffectAtom);
});
