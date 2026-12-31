import { getSongMetadataAsString } from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";

import type { SubsonicSong } from "../types/subsonicTypes.js";

const UNKNOWN_ARTIST_PLACEHOLDER = "[unknown artist]";
const UNKNOWN_ALBUM_PLACEHOLDER = "[unknown album]";

const normalizeCandidateTag = (
	value: string | undefined,
	unknownPlaceholder: string,
): string => {
	const raw = value ?? "";
	return raw.toLowerCase() === unknownPlaceholder ? "" : raw;
};

export const matchesSubsonicSong = (
	song: Song,
	candidate: SubsonicSong,
): boolean => {
	const title = getSongMetadataAsString(song, Song_MetadataTag.TITLE);
	const artist = getSongMetadataAsString(song, Song_MetadataTag.ARTIST);
	const album = getSongMetadataAsString(song, Song_MetadataTag.ALBUM);
	const candidateTitle = candidate.title ?? "";
	const candidateArtist = normalizeCandidateTag(
		candidate.artist,
		UNKNOWN_ARTIST_PLACEHOLDER,
	);
	const candidateAlbum = normalizeCandidateTag(
		candidate.album,
		UNKNOWN_ALBUM_PLACEHOLDER,
	);
	if (title === "" && artist === "" && album === "") {
		return (
			candidateTitle === "" && candidateArtist === "" && candidateAlbum === ""
		);
	}
	if (title === "") {
		return false;
	}
	if (artist === "" && album === "") {
		return (
			candidateTitle === title &&
			candidateArtist === "" &&
			candidateAlbum === ""
		);
	}
	return (
		candidateTitle === title &&
		(artist === "" || candidateArtist === artist) &&
		(album === "" || candidateAlbum === album)
	);
};

export const diffSongs = (
	targetSongs: Song[],
	existingSongs: SubsonicSong[],
): Song[] | undefined => {
	for (const [index, existingSong] of existingSongs.entries()) {
		if (index >= targetSongs.length) {
			return;
		}
		const targetSong = targetSongs[index];
		if (!matchesSubsonicSong(targetSong, existingSong)) {
			return;
		}
	}
	const toAddSongs: Song[] = [];
	for (const [index, targetSong] of targetSongs.entries()) {
		if (index >= existingSongs.length) {
			toAddSongs.push(targetSong);
		}
	}
	return toAddSongs;
};

export const diffResolvedSongs = (
	targetSongs: SubsonicSong[],
	existingSongs: SubsonicSong[],
): SubsonicSong[] | undefined => {
	if (existingSongs.length > targetSongs.length) {
		return undefined;
	}
	for (const [index, existingSong] of existingSongs.entries()) {
		if (targetSongs[index]?.id !== existingSong.id) {
			return undefined;
		}
	}
	return targetSongs.slice(existingSongs.length);
};
