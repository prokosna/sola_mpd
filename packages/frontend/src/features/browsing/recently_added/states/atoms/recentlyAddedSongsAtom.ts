import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { ROUTE_HOME_RECENTLY_ADDED } from "../../../../../const/routes";
import { atomWithSync } from "../../../../../lib/jotai/atomWithSync";
import { filterSongsByGlobalFilter } from "../../../../global_filter";
import { globalFilterTokensAtom } from "../../../../global_filter/states/atoms/globalFilterAtom";
import { pathnameAtom } from "../../../../location/states/atoms/locationAtom";
import { mpdCapabilitiesAtom } from "../../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../../profile/states/atoms/mpdProfileAtom";
import { songTableColumnViewAtom } from "../../../../song_table/states/atoms/songTableColumnViewAtom";
import { hasBrowserFilterSelection } from "../../../common/functions/browserFilter";
import { fetchBrowserSongs } from "../../../common/functions/browserSongs";
import { createSelectionMatcher } from "../../functions/recentlyAddedFiltering";
import { sortRecentlyAddedSongs } from "../../functions/recentlyAddedSongOrder";
import { sortSongsByPath } from "../../functions/sortSongsByPath";
import { recentlyAddedFastSongListAtom } from "./recentlyAddedFastStateAtom";
import { recentlyAddedFiltersAtom } from "./recentlyAddedFiltersAtom";

export const recentlyAddedSongsAsyncAtom = atomWithRefresh(async (get) => {
	const mpdClient = get(mpdClientAtom);
	const currentMpdProfile = get(currentMpdProfileAtom);
	const browserFilters = get(recentlyAddedFiltersAtom);

	if (currentMpdProfile === undefined || browserFilters === undefined) {
		return undefined;
	}

	return await fetchBrowserSongs(mpdClient, currentMpdProfile, browserFilters);
});

const recentlyAddedSlowSongsAtom = atomWithSync(recentlyAddedSongsAsyncAtom);

const recentlyAddedFastOrderedSongsAtom = atom((get) =>
	sortRecentlyAddedSongs(get(recentlyAddedFastSongListAtom)),
);

const recentlyAddedFastSongsAtom = atom((get) => {
	const orderedSongs = get(recentlyAddedFastOrderedSongsAtom);
	const browserFilters = get(recentlyAddedFiltersAtom);
	if (browserFilters === undefined) {
		return undefined;
	}
	if (!hasBrowserFilterSelection(browserFilters)) {
		return [];
	}
	const entries = browserFilters
		.filter((filter) => filter.selectedValues.length > 0)
		.map((filter) => ({ tag: filter.tag, values: filter.selectedValues }));
	return orderedSongs.filter(createSelectionMatcher(entries));
});

const recentlyAddedSongsAtom = atom((get) => {
	const capabilities = get(mpdCapabilitiesAtom);
	if (capabilities === undefined) {
		return undefined;
	}
	if (capabilities.isMpd024OrLater) {
		return get(recentlyAddedFastSongsAtom);
	}
	const songs = get(recentlyAddedSlowSongsAtom);
	return songs === undefined ? undefined : sortSongsByPath(songs);
});

export const recentlyAddedVisibleSongsAtom = atom((get) => {
	const recentlyAddedSongs = get(recentlyAddedSongsAtom);
	const songTableColumns = get(songTableColumnViewAtom);
	const globalFilterTokens = get(globalFilterTokensAtom);
	const pathname = get(pathnameAtom);

	if (
		pathname !== ROUTE_HOME_RECENTLY_ADDED ||
		recentlyAddedSongs === undefined ||
		songTableColumns === undefined
	) {
		return undefined;
	}

	return filterSongsByGlobalFilter(
		recentlyAddedSongs,
		globalFilterTokens,
		songTableColumns,
	);
});

export const recentlyAddedUnfilteredCountAtom = atom(
	(get) => get(recentlyAddedSongsAtom)?.length,
);
