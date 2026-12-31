import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { selectedFileExploreFolderAtom } from "./fileExploreFoldersAtom";
import { fileExploreSongsAsyncAtom } from "./fileExploreSongsAtom";

export const isFileExploreLoadingAtom = atom(true);

const fileExploreSongsLoadStateAtom = atomLoadState(
	() => fileExploreSongsAsyncAtom,
);

const raiseFileExploreLoadingEffectAtom = atomEffect((get, set) => {
	get(selectedFileExploreFolderAtom);
	set(isFileExploreLoadingAtom, true);
});

const clearFileExploreLoadingOnErrorEffectAtom = atomEffect((get, set) => {
	if (get(fileExploreSongsLoadStateAtom) === "error") {
		set(isFileExploreLoadingAtom, false);
	}
});

export const syncFileExploreLoadingEffectAtom = atomEffect((get) => {
	get(raiseFileExploreLoadingEffectAtom);
	get(clearFileExploreLoadingOnErrorEffectAtom);
});
