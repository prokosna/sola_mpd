import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { selectedPlaylistAtom } from "./playlistAtom";
import { playlistSongsAsyncAtom } from "./playlistSongsAtom";

export const isPlaylistLoadingAtom = atom(true);

const playlistSongsLoadStateAtom = atomLoadState(() => playlistSongsAsyncAtom);

export const syncPlaylistLoadingEffectAtom = atomEffect((get, set) => {
	get(selectedPlaylistAtom);
	const loadState = get(playlistSongsLoadStateAtom);
	if (loadState === "error") {
		set(isPlaylistLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isPlaylistLoadingAtom, true);
	}
});
