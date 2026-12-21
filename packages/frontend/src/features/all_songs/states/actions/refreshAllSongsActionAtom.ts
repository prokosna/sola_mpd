import { atom } from "jotai";

import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { allSongsAsyncAtom } from "../atoms/allSongsAtom";
import {
	allSongsFastLoadGenerationAtom,
	allSongsFastStateAtom,
	initialAllSongsFastState,
} from "../atoms/allSongsFastStateAtom";
import { setAllSongsFastStateActionAtom } from "./setAllSongsFastStateActionAtom";

/**
 * Fast mode only resets the accumulator: the All Songs page restarts the load
 * when it is shown, so a refresh while the user is elsewhere does not pull the
 * whole library in the background.
 */
export const refreshAllSongsActionAtom = atom(null, (get, set) => {
	const capabilities = get(mpdCapabilitiesAtom);
	if (capabilities === undefined) {
		return;
	}
	if (!capabilities.isMpd024OrLater) {
		set(allSongsAsyncAtom);
		return;
	}

	const profile = get(currentMpdProfileAtom);
	if (profile === undefined) {
		return;
	}
	const state = get(allSongsFastStateAtom);
	if (
		state.songs.length === 0 &&
		!state.isLoading &&
		state.hasMore &&
		state.error === undefined
	) {
		return;
	}
	set(allSongsFastLoadGenerationAtom, get(allSongsFastLoadGenerationAtom) + 1);
	set(setAllSongsFastStateActionAtom, profile.name, initialAllSongsFastState);
});
