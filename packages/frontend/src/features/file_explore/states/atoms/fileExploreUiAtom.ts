import { atom } from "jotai";
import { atomEffect } from "jotai-effect";

import { atomLoadState } from "../../../../lib/jotai/atomLoadState";
import { selectedFileExploreFolderAtom } from "./fileExploreFoldersAtom";
import { fileExploreSongsAsyncAtom } from "./fileExploreSongsAtom";

export const isFileExploreLoadingAtom = atom(true);

const fileExploreSongsLoadStateAtom = atomLoadState(
	() => fileExploreSongsAsyncAtom,
);

export const syncFileExploreLoadingEffectAtom = atomEffect((get, set) => {
	get(selectedFileExploreFolderAtom);
	const loadState = get(fileExploreSongsLoadStateAtom);
	if (loadState === "error") {
		set(isFileExploreLoadingAtom, false);
	} else if (loadState === "loading") {
		set(isFileExploreLoadingAtom, true);
	}
});
