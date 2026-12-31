import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { playQueueSongsAsyncAtom } from "./playQueueSongsAtom";

export const isPlayQueueLoadingAtom = atom(true);

const playQueueSongsLoadStateAtom = atomLoadState(
	() => playQueueSongsAsyncAtom,
);

export const syncPlayQueueLoadingEffectAtom = atomEffect((get, set) => {
	get(mpdClientAtom);
	get(currentMpdProfileAtom);
	const loadState = get(playQueueSongsLoadStateAtom);
	if (loadState === "error") {
		set(isPlayQueueLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isPlayQueueLoadingAtom, true);
	}
});
