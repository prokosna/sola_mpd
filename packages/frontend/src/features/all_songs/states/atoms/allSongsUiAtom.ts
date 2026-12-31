import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { allSongsAsyncAtom } from "./allSongsAtom";

export const isAllSongsLoadingAtom = atom(true);

const allSongsLoadStateAtom = atomLoadState(() => allSongsAsyncAtom);

export const syncAllSongsLoadingEffectAtom = atomEffect((get, set) => {
	get(mpdClientAtom);
	get(currentMpdProfileAtom);
	if (get(mpdCapabilitiesAtom)?.isMpd024OrLater !== false) {
		return;
	}
	const loadState = get(allSongsLoadStateAtom);
	if (loadState === "error") {
		set(isAllSongsLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isAllSongsLoadingAtom, true);
	}
});
