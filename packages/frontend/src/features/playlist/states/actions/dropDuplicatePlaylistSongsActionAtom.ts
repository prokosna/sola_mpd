import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { buildDropDuplicatePlaylistSongsCommands } from "../../functions/playlistSongOperations";
import { playlistSongsAtom } from "../atoms/playlistSongsAtom";

export const dropDuplicatePlaylistSongsActionAtom = atom(
	null,
	async (get, _set, params: { sortedSongs: Song[]; playlistName: string }) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		const allSongs = get(playlistSongsAtom);
		let duplicateCount = 0;
		if (
			mpdClient !== undefined &&
			profile !== undefined &&
			allSongs !== undefined
		) {
			const result = buildDropDuplicatePlaylistSongsCommands(
				params.sortedSongs,
				allSongs,
				params.playlistName,
				profile,
			);
			duplicateCount = result.duplicateCount;
			if (duplicateCount > 0) {
				await mpdClient.commandBulk(result.commands);
			}
		}
		if (duplicateCount === 0) {
			showNotification({
				status: "info",
				title: "No duplicated songs",
				description: "There are no duplicated songs to remove.",
			});
			return;
		}
		showNotification({
			status: "success",
			title: "Songs successfully removed",
			description: `${duplicateCount} duplicated songs have been removed from the playlist "${params.playlistName}".`,
		});
	},
);
