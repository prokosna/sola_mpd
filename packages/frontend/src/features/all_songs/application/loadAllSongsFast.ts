import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd";
import {
	type AllSongsFastProgress,
	appendAllSongsFastChunk,
} from "../functions/allSongsFastLoading";
import { fetchAllSongsFastChunk } from "./fetchAllSongsFastChunk";

export type LoadAllSongsFastOptions = {
	mpdClient: MpdClient;
	profile: MpdProfile;
	initialSongs: Song[];
	initialOffset: number;
	chunkSize: number;
	onProgress?: (progress: AllSongsFastProgress) => void;
	fetchChunk?: typeof fetchAllSongsFastChunk;
};

// `onProgress` fires after each chunk so the table can render a growing list
// while the remaining pages are still in flight.
export async function loadAllSongsFast(
	options: LoadAllSongsFastOptions,
): Promise<AllSongsFastProgress> {
	const {
		mpdClient,
		profile,
		initialSongs,
		initialOffset,
		chunkSize,
		onProgress,
		fetchChunk = fetchAllSongsFastChunk,
	} = options;

	let progress: AllSongsFastProgress = {
		songs: initialSongs,
		offset: initialOffset,
		hasMore: true,
	};

	while (progress.hasMore) {
		const chunk = await fetchChunk(
			mpdClient,
			profile,
			progress.offset,
			chunkSize,
		);
		progress = appendAllSongsFastChunk(progress, chunk, chunkSize);
		onProgress?.(progress);
	}

	return progress;
}
