import type { RadioStation } from "../models/radio_station_pb.js";
import { type Song, Song_MetadataTag } from "../models/song_pb.js";

import { findRadioStationForUri } from "./radioStation.js";
import { getSongMetadataAsString } from "./songMetadata.js";

const URI_SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:\/\//;

// MPD also uses file:// for local files outside the music directory.
const LOCAL_FILE_URI_RE = /^file:\/\//i;

export function isStreamUri(path: string): boolean {
	return URI_SCHEME_RE.test(path) && !LOCAL_FILE_URI_RE.test(path);
}

export function getStreamDisplayName(
	song: Song,
	stations: RadioStation[] = [],
): string {
	return (
		findRadioStationForUri(song.path, stations)?.name ||
		getSongMetadataAsString(song, Song_MetadataTag.NAME) ||
		song.path
	);
}

export function formatStreamLines(
	song: Song,
	stations: RadioStation[] = [],
): {
	primary: string;
	secondary: string;
} {
	const displayName = getStreamDisplayName(song, stations);
	const primary =
		getSongMetadataAsString(song, Song_MetadataTag.TITLE) || displayName;
	return {
		primary,
		secondary: primary === displayName ? "" : displayName,
	};
}
