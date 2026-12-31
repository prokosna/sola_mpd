import {
	convertAudioFormatToString,
	getSongMetadataAsAudioFormat,
	getSongMetadataAsNumber,
	getSongMetadataAsString,
	getSongMetadataAsTimestampMs,
} from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

export type SongOutput = {
	path: string;
	title: string;
	name: string;
	artist: string;
	album_artist: string;
	album: string;
	genre: string;
	composer: string;
	track: number | null;
	disc: number | null;
	date: string;
	duration_seconds: number | null;
	format: string;
	added_at: string | null;
	updated_at: string | null;
	label: string;
	comment: string;
	queue_position?: number;
	queue_id?: number;
};

function metadataNumber(song: Song, tag: Song_MetadataTag): number | null {
	return getSongMetadataAsNumber(song, tag) ?? null;
}

function metadataNonNegativeInt(
	song: Song,
	tag: Song_MetadataTag,
): number | undefined {
	const value = getSongMetadataAsNumber(song, tag);
	if (value === undefined || !Number.isInteger(value) || value < 0) {
		return undefined;
	}
	return value;
}

function metadataTimestampIso(
	song: Song,
	tag: Song_MetadataTag,
): string | null {
	const ms = getSongMetadataAsTimestampMs(song, tag);
	return ms === undefined ? null : new Date(ms).toISOString();
}

function metadataFormatString(song: Song, tag: Song_MetadataTag): string {
	const format = getSongMetadataAsAudioFormat(song, tag);
	return format === undefined ? "" : convertAudioFormatToString(format);
}

/**
 * Converts a Song protobuf message into a flat, LLM-friendly object.
 * Emit `queue_position` / `queue_id` only when requested because `parseSong`
 * sets protobuf-default `0` for `POSITION` and `ID` on non-queue songs.
 */
export function songToOutput(
	song: Song,
	options?: { includeQueuePosition?: boolean },
): SongOutput {
	const s = (tag: Song_MetadataTag) => getSongMetadataAsString(song, tag);
	const duration = metadataNumber(song, Song_MetadataTag.DURATION);
	const includeQueuePosition = options?.includeQueuePosition ?? false;
	const queuePosition = includeQueuePosition
		? metadataNonNegativeInt(song, Song_MetadataTag.POSITION)
		: undefined;
	const queueId = includeQueuePosition
		? metadataNonNegativeInt(song, Song_MetadataTag.ID)
		: undefined;
	return {
		path: song.path,
		title: s(Song_MetadataTag.TITLE),
		name: s(Song_MetadataTag.NAME),
		artist: s(Song_MetadataTag.ARTIST),
		album_artist: s(Song_MetadataTag.ALBUM_ARTIST),
		album: s(Song_MetadataTag.ALBUM),
		genre: s(Song_MetadataTag.GENRE),
		composer: s(Song_MetadataTag.COMPOSER),
		track: metadataNumber(song, Song_MetadataTag.TRACK),
		disc: metadataNumber(song, Song_MetadataTag.DISC),
		date: s(Song_MetadataTag.DATE),
		duration_seconds: duration !== null && duration > 0 ? duration : null,
		format: metadataFormatString(song, Song_MetadataTag.FORMAT),
		added_at: metadataTimestampIso(song, Song_MetadataTag.ADDED_AT),
		updated_at: metadataTimestampIso(song, Song_MetadataTag.UPDATED_AT),
		label: s(Song_MetadataTag.LABEL),
		comment: s(Song_MetadataTag.COMMENT),
		...(queuePosition !== undefined ? { queue_position: queuePosition } : {}),
		...(queueId !== undefined ? { queue_id: queueId } : {}),
	};
}
