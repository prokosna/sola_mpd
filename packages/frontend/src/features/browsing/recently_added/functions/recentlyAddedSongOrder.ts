import { getSongMetadataAsTimestampMs } from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

function localDayKey(song: Song): number | undefined {
	const ms = getSongMetadataAsTimestampMs(song, Song_MetadataTag.ADDED_AT);
	if (ms === undefined) {
		return undefined;
	}
	const date = new Date(ms);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	).getTime();
}

// Day buckets, not raw time: MPD stamps `added` per scan, so one disc's tracks
// can straddle a second and discs of one import are scanned in any order.
export function sortRecentlyAddedSongs(songs: Song[]): Song[] {
	return songs
		.map((song) => ({ song, day: localDayKey(song) }))
		.sort((a, b) => {
			if (a.day !== b.day) {
				if (a.day === undefined) {
					return 1;
				}
				if (b.day === undefined) {
					return -1;
				}
				return b.day - a.day;
			}
			if (a.song.path < b.song.path) {
				return -1;
			}
			if (a.song.path > b.song.path) {
				return 1;
			}
			return 0;
		})
		.map(({ song }) => song);
}
