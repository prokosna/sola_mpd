import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { selectedPlaylistAtom } from "./playlistAtom";
import { playlistSongsAsyncAtom } from "./playlistSongsAtom";

export const isPlaylistLoadingAtom = atom(true);

const playlistSongsLoadStateAtom = atomLoadState(() => playlistSongsAsyncAtom);

const raisePlaylistLoadingEffectAtom = atomEffect((get, set) => {
	get(selectedPlaylistAtom);
	set(isPlaylistLoadingAtom, true);
});

const clearPlaylistLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(playlistSongsLoadStateAtom) === "error") {
		set(isPlaylistLoadingAtom, false);
	}
});

export const syncPlaylistLoadingEffectAtom = atomEffect((get) => {
	get(raisePlaylistLoadingEffectAtom);
	get(clearPlaylistLoadingOnErrorEffectAtom);
});
