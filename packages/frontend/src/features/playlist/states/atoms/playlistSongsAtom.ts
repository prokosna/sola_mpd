import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { ROUTE_HOME_PLAYLIST } from "../../../../const/routes";
import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import {
	filterSongsByGlobalFilter,
	globalFilterAtom,
} from "../../../global_filter";
import { pathnameAtom } from "../../../location/states/atoms/locationAtom";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { assignSongIndices } from "../../../song_table";
import { songTableColumnViewAtom } from "../../../song_table/states/atoms/songTableColumnViewAtom";
import { fetchPlaylistSongs } from "../../application/fetchPlaylistSongs";

import { selectedPlaylistAtom } from "./playlistAtom";

export const playlistSongsAsyncAtom = atomWithRefresh(async (get) => {
	const mpdClient = get(mpdClientAtom);
	const profile = get(currentMpdProfileAtom);
	const selectedPlaylist = get(selectedPlaylistAtom);

	if (profile === undefined) {
		return undefined;
	}
	if (selectedPlaylist === undefined) {
		return [];
	}

	const songs = await fetchPlaylistSongs(mpdClient, profile, selectedPlaylist);
	return assignSongIndices(songs);
});

export const playlistSongsAtom = atomWithSync(playlistSongsAsyncAtom);

export const playlistVisibleSongsAtom = atom((get) => {
	const playlistSongs = get(playlistSongsAtom);
	const songTableColumns = get(songTableColumnViewAtom);
	const globalFilter = get(globalFilterAtom);
	const pathname = get(pathnameAtom);

	if (
		pathname !== ROUTE_HOME_PLAYLIST ||
		playlistSongs === undefined ||
		songTableColumns === undefined
	) {
		return undefined;
	}

	return filterSongsByGlobalFilter(
		playlistSongs,
		globalFilter,
		songTableColumns,
	);
});

export const playlistUnfilteredCountAtom = atom(
	(get) => get(playlistSongsAtom)?.length,
);
