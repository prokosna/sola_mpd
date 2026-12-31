import type { Folder } from "@sola_mpd/shared/src/models/file_explore_pb.js";
import { atom } from "jotai";

import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { hasFolder } from "../../functions/fileExploreTree";
import {
	fileExploreFoldersAsyncAtom,
	fileExploreRefreshGenerationAtom,
	selectedFileExploreFolderAtom,
} from "../atoms/fileExploreFoldersAtom";
import { fileExploreSongsAsyncAtom } from "../atoms/fileExploreSongsAtom";
import { setSelectedFileExploreFolderActionAtom } from "./setSelectedFileExploreFolderActionAtom";

/**
 * Listing a folder the update removed makes MPD fail, so the selection is
 * cleared instead of refreshing its songs. The folder list is a full `listall`,
 * so it is awaited only when there is a selection to check.
 */
export const refreshFileExploreActionAtom = atom(null, async (get, set) => {
	const profile = get(currentMpdProfileAtom);
	if (profile === undefined) {
		return;
	}

	set(fileExploreFoldersAsyncAtom);
	if (get(selectedFileExploreFolderAtom) === undefined) {
		return;
	}
	const generation = get(fileExploreRefreshGenerationAtom) + 1;
	set(fileExploreRefreshGenerationAtom, generation);
	let folders: Folder[];
	try {
		folders = await get(fileExploreFoldersAsyncAtom);
	} catch {
		// The folder tree reports its own load failure when it is shown.
		return;
	}
	if (
		get(currentMpdProfileAtom)?.name !== profile.name ||
		get(fileExploreRefreshGenerationAtom) !== generation
	) {
		return;
	}

	const selected = get(selectedFileExploreFolderAtom);
	if (selected === undefined) {
		return;
	}
	if (hasFolder(folders, selected.path)) {
		set(fileExploreSongsAsyncAtom);
	} else {
		set(setSelectedFileExploreFolderActionAtom, undefined);
	}
});
