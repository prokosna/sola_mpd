import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import {
	type ProfileScopedState,
	selectProfileScopedState,
} from "../../../../common/functions/profileScopedState";
import { currentMpdProfileAtom } from "../../../../profile/states/atoms/mpdProfileAtom";

export type RecentlyAddedFastState = {
	songs: Song[];
	daysVisible: number;
	isLoading: boolean;
	hasMore: boolean;
	// Bumped by every refresh; in-flight loads captured an older value and
	// must not write their result.
	generation: number;
	// The cutoff `songs` was fetched with. A refresh re-queries from it rather
	// than from a recomputed one, which would slide forward with the clock and
	// drop loaded songs while `hasMore` stays false.
	since?: Date;
	error?: string;
};

export const initialRecentlyAddedFastState: RecentlyAddedFastState = {
	songs: [],
	daysVisible: 0,
	isLoading: false,
	hasMore: true,
	generation: 0,
};

export const storedRecentlyAddedFastStateAtom = atom<
	ProfileScopedState<RecentlyAddedFastState> | undefined
>(undefined);

export const recentlyAddedFastStateAtom = atom((get) =>
	selectProfileScopedState(
		get(storedRecentlyAddedFastStateAtom),
		get(currentMpdProfileAtom)?.name,
		initialRecentlyAddedFastState,
	),
);

// Loading-flag and error updates replace the state object but keep `songs`;
// consumers of the song list read this so they skip those recomputations.
export const recentlyAddedFastSongListAtom = atom(
	(get) => get(recentlyAddedFastStateAtom).songs,
);
