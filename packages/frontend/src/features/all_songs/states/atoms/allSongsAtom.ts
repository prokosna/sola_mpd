import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { ROUTE_HOME_ALL_SONGS } from "../../../../const/routes";
import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { filterSongsByGlobalFilter } from "../../../global_filter";
import { globalFilterTokensAtom } from "../../../global_filter/states/atoms/globalFilterAtom";
import { pathnameAtom } from "../../../location/states/atoms/locationAtom";
import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { songTableColumnViewAtom } from "../../../song_table/states/atoms/songTableColumnViewAtom";
import { fetchAllSongs } from "../../functions/allSongsFetching";
import { allSongsFastStateAtom } from "./allSongsFastStateAtom";

export const allSongsAsyncAtom = atomWithRefresh(async (get) => {
	const mpdClient = get(mpdClientAtom);
	const profile = get(currentMpdProfileAtom);

	if (profile === undefined) {
		return undefined;
	}

	return await fetchAllSongs(mpdClient, profile);
});

const allSongsSlowAtom = atomWithSync(allSongsAsyncAtom);

const allSongsFastAtom = atom((get) => {
	return get(allSongsFastStateAtom).songs;
});

export const allSongsAtom = atom((get) => {
	const capabilities = get(mpdCapabilitiesAtom);
	if (capabilities === undefined) {
		return undefined;
	}
	if (capabilities.isMpd024OrLater) {
		return get(allSongsFastAtom);
	}
	return get(allSongsSlowAtom);
});

export const allVisibleSongsAtom = atom((get) => {
	const allSongs = get(allSongsAtom);
	const songTableColumns = get(songTableColumnViewAtom);
	const globalFilterTokens = get(globalFilterTokensAtom);
	const pathname = get(pathnameAtom);

	if (
		pathname !== ROUTE_HOME_ALL_SONGS ||
		allSongs === undefined ||
		songTableColumns === undefined
	) {
		return undefined;
	}

	return filterSongsByGlobalFilter(
		allSongs,
		globalFilterTokens,
		songTableColumns,
	);
});

export const allSongsUnfilteredCountAtom = atom(
	(get) => get(allSongsAtom)?.length,
);
