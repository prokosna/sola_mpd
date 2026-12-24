import { atom } from "jotai";

import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../../profile/states/atoms/mpdProfileAtom";
import { statsAtom } from "../../../../stats/states/atoms/statsAtom";
import { fetchRecentlyAddedFastDelta } from "../../application/fetchRecentlyAddedFastDelta";
import {
	RECENTLY_ADDED_MAX_DAYS,
	RECENTLY_ADDED_STEP_DAYS,
} from "../../const/recentlyAddedDefaults";
import { computeSinceTime } from "../../functions/recentlyAddedFastFetch";
import { recentlyAddedFastStateAtom } from "../atoms/recentlyAddedFastStateAtom";
import { clearRecentlyAddedFastStateActionAtom } from "./clearRecentlyAddedFastStateActionAtom";
import { setRecentlyAddedFastStateActionAtom } from "./setRecentlyAddedFastStateActionAtom";

/**
 * Keeps extending past a step that yields nothing — a quiet period in the
 * library — so one scroll trigger always either surfaces songs or terminates
 * the loader, instead of asking the user to scroll again for each empty step.
 */
export const loadMoreRecentlyAddedFastStateActionAtom = atom(
	null,
	async (get, set) => {
		const state = get(recentlyAddedFastStateAtom);
		if (state.isLoading || !state.hasMore) {
			return;
		}

		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		const stats = get(statsAtom);
		if (profile === undefined) {
			return;
		}

		set(setRecentlyAddedFastStateActionAtom, profile.name, {
			...state,
			isLoading: true,
			error: undefined,
		});

		const generation = state.generation;
		const isSuperseded = () =>
			get(currentMpdProfileAtom)?.name !== profile.name ||
			get(recentlyAddedFastStateAtom).generation !== generation;

		let songs = state.songs;
		let daysVisible = state.daysVisible;
		let since = state.since;
		let hasMore = true;

		try {
			while (true) {
				const nextDaysVisible = daysVisible + RECENTLY_ADDED_STEP_DAYS;
				const nextSince = computeSinceTime(nextDaysVisible);
				const delta = await fetchRecentlyAddedFastDelta(
					mpdClient,
					profile,
					nextSince,
					songs.length,
				);
				if (isSuperseded()) {
					return;
				}
				daysVisible = nextDaysVisible;
				since = nextSince;
				songs = songs.concat(delta);

				if (stats !== undefined && songs.length >= stats.songsCount) {
					hasMore = false;
					break;
				}
				if (daysVisible >= RECENTLY_ADDED_MAX_DAYS) {
					hasMore = false;
					break;
				}
				if (delta.length > 0) {
					break;
				}
			}
			set(setRecentlyAddedFastStateActionAtom, profile.name, {
				songs,
				daysVisible,
				isLoading: false,
				hasMore,
				generation,
				since,
			});
		} catch (e) {
			// A refresh replaced the state under this load, so its failure is moot.
			if (
				get(currentMpdProfileAtom)?.name === profile.name &&
				get(recentlyAddedFastStateAtom).generation !== generation
			) {
				return;
			}
			if (!isSuperseded()) {
				set(setRecentlyAddedFastStateActionAtom, profile.name, {
					songs,
					daysVisible,
					isLoading: false,
					hasMore: true,
					generation,
					since,
					error: e instanceof Error ? e.message : String(e),
				});
			}
			throw e;
		} finally {
			// A stale `isLoading: true` would otherwise block every retry once the
			// user switches back to this profile.
			if (get(currentMpdProfileAtom)?.name !== profile.name) {
				set(clearRecentlyAddedFastStateActionAtom, profile.name);
			}
		}
	},
);
