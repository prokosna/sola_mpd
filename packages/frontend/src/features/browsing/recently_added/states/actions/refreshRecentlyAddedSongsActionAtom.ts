import { atom } from "jotai";

import { refreshAllSongsActionAtom } from "../../../../all_songs/states/actions/refreshAllSongsActionAtom";
import { mpdCapabilitiesAtom } from "../../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../../profile/states/atoms/mpdProfileAtom";
import {
	computeSinceTime,
	fetchRecentlyAddedFastDelta,
} from "../../functions/recentlyAddedFastFetch";
import {
	initialRecentlyAddedFastState,
	recentlyAddedFastStateAtom,
} from "../atoms/recentlyAddedFastStateAtom";
import { recentlyAddedFilterValuesMapAsyncAtom } from "../atoms/recentlyAddedFiltersAtom";
import { recentlyAddedSongsAsyncAtom } from "../atoms/recentlyAddedSongsAtom";
import { clearRecentlyAddedFastStateActionAtom } from "./clearRecentlyAddedFastStateActionAtom";
import { setRecentlyAddedFastStateActionAtom } from "./setRecentlyAddedFastStateActionAtom";

/**
 * Fast mode re-fetches the whole loaded window in one request, so the user
 * keeps their scroll depth. It reuses the stored cutoff, so `hasMore` stays
 * valid: imports never add songs older than it, and `stats` may still be stale.
 */
export const refreshRecentlyAddedSongsActionAtom = atom(
	null,
	async (get, set) => {
		const capabilities = get(mpdCapabilitiesAtom);
		const profile = get(currentMpdProfileAtom);
		if (capabilities === undefined || profile === undefined) {
			return;
		}

		if (!capabilities.isMpd024OrLater) {
			set(recentlyAddedSongsAsyncAtom);
			set(recentlyAddedFilterValuesMapAsyncAtom);
			// The panel ordering is derived from the full library.
			set(refreshAllSongsActionAtom);
			return;
		}

		const state = get(recentlyAddedFastStateAtom);
		// A failed initial load is reset too, so the page's initial-load effect
		// retries once MPD is back.
		if (
			state.daysVisible === 0 &&
			!state.isLoading &&
			state.error === undefined
		) {
			return;
		}

		const generation = state.generation + 1;
		if (state.daysVisible === 0) {
			set(setRecentlyAddedFastStateActionAtom, profile.name, {
				...initialRecentlyAddedFastState,
				generation,
			});
			return;
		}

		set(setRecentlyAddedFastStateActionAtom, profile.name, {
			...state,
			isLoading: true,
			generation,
		});
		const isSuperseded = () =>
			get(currentMpdProfileAtom)?.name !== profile.name ||
			get(recentlyAddedFastStateAtom).generation !== generation;

		try {
			const songs = await fetchRecentlyAddedFastDelta(
				get(mpdClientAtom),
				profile,
				state.since ?? computeSinceTime(state.daysVisible),
				0,
			);
			if (isSuperseded()) {
				return;
			}
			set(setRecentlyAddedFastStateActionAtom, profile.name, {
				songs,
				daysVisible: state.daysVisible,
				isLoading: false,
				hasMore: state.hasMore,
				generation,
				since: state.since,
			});
		} catch (e) {
			// A superseded refresh's failure is moot: a newer refresh or another
			// profile owns the state now.
			if (isSuperseded()) {
				return;
			}
			set(setRecentlyAddedFastStateActionAtom, profile.name, {
				...state,
				isLoading: false,
				generation,
				error: e instanceof Error ? e.message : String(e),
			});
			throw e;
		} finally {
			// A stale `isLoading: true` would otherwise block every load once the
			// user switches back to this profile.
			if (get(currentMpdProfileAtom)?.name !== profile.name) {
				set(clearRecentlyAddedFastStateActionAtom, profile.name);
			}
		}
	},
);
