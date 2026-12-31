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

const raisePlayQueueLoadingEffectAtom = atomEffect((get, set) => {
	get(mpdClientAtom);
	get(currentMpdProfileAtom);
	set(isPlayQueueLoadingAtom, true);
});

const clearPlayQueueLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(playQueueSongsLoadStateAtom) === "error") {
		set(isPlayQueueLoadingAtom, false);
	}
});

export const syncPlayQueueLoadingEffectAtom = atomEffect((get) => {
	get(raisePlayQueueLoadingEffectAtom);
	get(clearPlayQueueLoadingOnErrorEffectAtom);
});
