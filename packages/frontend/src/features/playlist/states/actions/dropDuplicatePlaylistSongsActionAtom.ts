import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { buildDropDuplicatePlaylistSongsCommands } from "../../functions/playlistSongOperations";
import { playlistSongsAtom } from "../atoms/playlistSongsAtom";

export const dropDuplicatePlaylistSongsActionAtom = atom(
	null,
	async (
		get,
		_set,
		params: { sortedSongs: Song[]; playlistName: string },
	): Promise<number> => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		const allSongs = get(playlistSongsAtom);
		if (
			mpdClient === undefined ||
			profile === undefined ||
			allSongs === undefined
		) {
			return 0;
		}
		const { commands, duplicateCount } =
			buildDropDuplicatePlaylistSongsCommands(
				params.sortedSongs,
				params.playlistName,
				profile,
				allSongs,
			);
		if (duplicateCount === 0) {
			return 0;
		}
		await mpdClient.commandBulk(commands);
		return duplicateCount;
	},
);
