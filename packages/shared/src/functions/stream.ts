import { type Song, Song_MetadataTag } from "../models/song_pb.js";

import { getSongMetadataAsString } from "./songMetadata.js";

const URI_SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:\/\//;

// MPD also uses file:// for local files outside the music directory.
const LOCAL_FILE_URI_RE = /^file:\/\//i;

export function isStreamUri(path: string): boolean {
	return URI_SCHEME_RE.test(path) && !LOCAL_FILE_URI_RE.test(path);
}

export function getStreamDisplayName(song: Song): string {
	return getSongMetadataAsString(song, Song_MetadataTag.NAME) || song.path;
}

export function formatStreamLines(song: Song): {
	primary: string;
	secondary: string;
} {
	const displayName = getStreamDisplayName(song);
	const primary =
		getSongMetadataAsString(song, Song_MetadataTag.TITLE) || displayName;
	return {
		primary,
		secondary: primary === displayName ? "" : displayName,
	};
}
