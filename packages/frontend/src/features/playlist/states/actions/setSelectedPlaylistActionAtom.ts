import type { Playlist } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { atom } from "jotai";

import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { profileScopedSelectedPlaylistAtom } from "../atoms/playlistAtom";

export const setSelectedPlaylistActionAtom = atom(
	null,
	(get, set, playlist: Playlist | undefined) => {
		const profileName = get(currentMpdProfileAtom)?.name;
		if (profileName === undefined) {
			set(profileScopedSelectedPlaylistAtom, undefined);
			return;
		}
		set(profileScopedSelectedPlaylistAtom, { profileName, state: playlist });
	},
);
