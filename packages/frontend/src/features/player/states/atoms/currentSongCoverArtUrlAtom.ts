import { isStreamUri } from "@sola_mpd/shared/src/functions/stream.js";
import { atom } from "jotai";

import { buildCoverArtUrl } from "../../../cover_art";
import { currentMpdProfileAtom } from "../../../profile";
import { statsAtom } from "../../../stats";
import { currentSongAtom } from "./currentSongAtom";

export const currentSongCoverArtUrlAtom = atom((get) => {
	const song = get(currentSongAtom);
	const profile = get(currentMpdProfileAtom);
	const stats = get(statsAtom);

	// Without stats the version is unknown, and the response is cached for good.
	if (
		song === undefined ||
		profile === undefined ||
		stats === undefined ||
		isStreamUri(song.path)
	) {
		return undefined;
	}

	return buildCoverArtUrl({
		profileName: profile.name,
		path: song.path,
		version: String(stats.lastUpdated?.seconds ?? 0),
	});
});
