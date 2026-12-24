import { getSongMetadataAsString } from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	formatStreamLines,
	isStreamUri,
} from "@sola_mpd/shared/src/functions/stream.js";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

export type SongInformationLines = {
	firstLine: string;
	secondLine: string;
	thirdLine: string;
};

export function formatSongInformationLines(
	song: Song | undefined,
	stations?: RadioStation[],
): SongInformationLines {
	if (song === undefined) {
		return { firstLine: "Not playing", secondLine: "", thirdLine: "" };
	}

	let firstLine = getSongMetadataAsString(song, Song_MetadataTag.TITLE);
	let secondLine = getSongMetadataAsString(song, Song_MetadataTag.ALBUM);
	if (isStreamUri(song.path)) {
		({ primary: firstLine, secondary: secondLine } = formatStreamLines(
			song,
			stations,
		));
	}

	const artist = getSongMetadataAsString(song, Song_MetadataTag.ARTIST);
	const albumArtist = getSongMetadataAsString(
		song,
		Song_MetadataTag.ALBUM_ARTIST,
	);
	const composer = getSongMetadataAsString(song, Song_MetadataTag.COMPOSER);
	const date = getSongMetadataAsString(song, Song_MetadataTag.DATE);
	let thirdLine = "";
	thirdLine += artist !== "" ? artist : albumArtist;
	thirdLine += composer !== "" ? ` / ${composer}` : "";
	thirdLine += date !== "" ? ` (${date})` : "";

	return { firstLine, secondLine, thirdLine };
}

export function formatCompactSongInformationLines(
	song: Song | undefined,
	stations?: RadioStation[],
): {
	top: string;
	bottom: string;
} {
	if (song !== undefined && isStreamUri(song.path)) {
		const { primary, secondary } = formatStreamLines(song, stations);
		return { top: primary, bottom: secondary };
	}

	const { firstLine, secondLine, thirdLine } = formatSongInformationLines(
		song,
		stations,
	);
	return {
		top: [firstLine, secondLine].filter((line) => line !== "").join(" / "),
		bottom: thirdLine || "-",
	};
}
