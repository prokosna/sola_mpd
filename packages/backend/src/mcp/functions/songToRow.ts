import {
	convertAudioFormatToString,
	getSongMetadataAsAudioFormat,
	getSongMetadataAsString,
	getSongMetadataAsTimestampMs,
} from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

// better-sqlite3 binds SQL NULL from and returns it as `null`, and raises on
// `undefined`. Keep `| null` on this internal row type so the SQL boundary
// stays honest; the port surface above is `undefined` like the rest.
export type IndexedSongRow = {
	path: string;
	title: string;
	artist: string;
	album_artist: string;
	album: string;
	genre: string;
	composer: string;
	label: string;
	track: number | null;
	disc: number | null;
	date: string;
	year: number | null;
	format: string;
	duration_seconds: number | null;
	added_at_ms: number | null;
	updated_at_ms: number | null;
};

function readDuration(song: Song): number | undefined {
	const value = song.metadata[Song_MetadataTag.DURATION];
	if (value === undefined || value.value.case !== "floatValue") {
		return undefined;
	}
	const seconds = value.value.value.value;
	if (seconds === undefined || !Number.isFinite(seconds) || seconds <= 0) {
		return undefined;
	}
	return seconds;
}

function readLeadingInt(song: Song, tag: Song_MetadataTag): number | undefined {
	const value = song.metadata[tag];
	if (value === undefined) {
		return undefined;
	}
	switch (value.value.case) {
		case "intValue":
		case "floatValue": {
			const n = value.value.value.value;
			return Number.isSafeInteger(n) && n >= 0 ? n : undefined;
		}
		case "stringValue": {
			const match = value.value.value.value.match(/^\s*(\d+)/);
			if (match === null) {
				return undefined;
			}
			const parsed = Number(match[1]);
			return Number.isSafeInteger(parsed) ? parsed : undefined;
		}
		default:
			return undefined;
	}
}

function readYear(date: string): number | undefined {
	if (date === "") {
		return undefined;
	}
	const match = date.match(/^\s*(\d{4})(?:\D|$)/);
	if (match === null) {
		return undefined;
	}
	const year = Number(match[1]);
	return Number.isFinite(year) ? year : undefined;
}

function readFormat(song: Song): string {
	const format = getSongMetadataAsAudioFormat(song, Song_MetadataTag.FORMAT);
	return format === undefined ? "" : convertAudioFormatToString(format);
}

/**
 * Pure function that flattens a `Song` into a row suitable for the analytical
 * mirror. The output is normalized: missing string tags collapse to "" and
 * missing numeric/timestamp tags to null (SQL NULL) so SQLite groups them
 * correctly.
 */
export function songToRow(song: Song): IndexedSongRow {
	const s = (tag: Song_MetadataTag) => getSongMetadataAsString(song, tag);
	const date = s(Song_MetadataTag.DATE);
	return {
		path: song.path,
		title: s(Song_MetadataTag.TITLE),
		artist: s(Song_MetadataTag.ARTIST),
		album_artist: s(Song_MetadataTag.ALBUM_ARTIST),
		album: s(Song_MetadataTag.ALBUM),
		genre: s(Song_MetadataTag.GENRE),
		composer: s(Song_MetadataTag.COMPOSER),
		label: s(Song_MetadataTag.LABEL),
		track: readLeadingInt(song, Song_MetadataTag.TRACK) ?? null,
		disc: readLeadingInt(song, Song_MetadataTag.DISC) ?? null,
		date,
		year: readYear(date) ?? null,
		format: readFormat(song),
		duration_seconds: readDuration(song) ?? null,
		added_at_ms:
			getSongMetadataAsTimestampMs(song, Song_MetadataTag.ADDED_AT) ?? null,
		updated_at_ms:
			getSongMetadataAsTimestampMs(song, Song_MetadataTag.UPDATED_AT) ?? null,
	};
}
