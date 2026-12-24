import { coverArtPolicyTag } from "@sola_mpd/shared/src/functions/coverArtPolicy.js";
import { isStreamUri } from "@sola_mpd/shared/src/functions/stream.js";
import { atom } from "jotai";

import { buildCoverArtUrl } from "../../../cover_art";
import { currentMpdProfileAtom } from "../../../profile";
import { statsAtom } from "../../../stats";
import { coverArtSettingsAtom } from "../../../workspace_settings";
import { currentSongAtom } from "./currentSongAtom";

export const currentSongCoverArtUrlAtom = atom((get) => {
	const song = get(currentSongAtom);
	const profile = get(currentMpdProfileAtom);
	const stats = get(statsAtom);
	const coverArtSettings = get(coverArtSettingsAtom);

	// The response is cached for good, so the version and the policy must be known.
	if (
		song === undefined ||
		profile === undefined ||
		stats === undefined ||
		coverArtSettings === undefined ||
		isStreamUri(song.path)
	) {
		return undefined;
	}

	return buildCoverArtUrl({
		profileName: profile.name,
		path: song.path,
		version: String(stats.lastUpdated?.seconds ?? 0),
		policy: coverArtPolicyTag(coverArtSettings),
	});
});
