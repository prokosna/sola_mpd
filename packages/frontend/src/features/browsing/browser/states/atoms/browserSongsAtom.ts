import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { ROUTE_HOME_BROWSER } from "../../../../../const/routes";
import { atomWithSync } from "../../../../../lib/jotai/atomWithSync";
import {
	filterSongsByGlobalFilter,
	globalFilterAtom,
} from "../../../../global_filter";
import { pathnameAtom } from "../../../../location/states/atoms/locationAtom";
import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../../profile/states/atoms/mpdProfileAtom";
import { songTableColumnViewAtom } from "../../../../song_table/states/atoms/songTableColumnViewAtom";
import { fetchBrowserSongs } from "../../../common/application/fetchBrowserSongs";
import { browserFiltersAtom } from "./browserFiltersAtom";

export const browserSongsAsyncAtom = atomWithRefresh(async (get) => {
	const mpdClient = get(mpdClientAtom);
	const currentMpdProfile = get(currentMpdProfileAtom);
	const browserFilters = get(browserFiltersAtom);

	if (currentMpdProfile === undefined || browserFilters === undefined) {
		return undefined;
	}

	return await fetchBrowserSongs(mpdClient, currentMpdProfile, browserFilters);
});

const browserSongsAtom = atomWithSync(browserSongsAsyncAtom);

export const browserVisibleSongsAtom = atom((get) => {
	const browserSongs = get(browserSongsAtom);
	const songTableColumns = get(songTableColumnViewAtom);
	const globalFilter = get(globalFilterAtom);
	const pathname = get(pathnameAtom);

	if (
		pathname !== ROUTE_HOME_BROWSER ||
		browserSongs === undefined ||
		songTableColumns === undefined
	) {
		return undefined;
	}

	return filterSongsByGlobalFilter(
		browserSongs,
		globalFilter,
		songTableColumns,
	);
});

export const browserUnfilteredCountAtom = atom(
	(get) => get(browserSongsAtom)?.length,
);
