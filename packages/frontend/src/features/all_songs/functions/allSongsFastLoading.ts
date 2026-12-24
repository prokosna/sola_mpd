import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

export type AllSongsFastProgress = {
	songs: Song[];
	offset: number;
	hasMore: boolean;
};

// A short chunk (fewer rows than requested) marks the end of the result set.
export function appendAllSongsFastChunk(
	progress: AllSongsFastProgress,
	chunk: Song[],
	chunkSize: number,
): AllSongsFastProgress {
	return {
		songs: progress.songs.concat(chunk),
		offset: progress.offset + chunk.length,
		hasMore: chunk.length >= chunkSize,
	};
}
