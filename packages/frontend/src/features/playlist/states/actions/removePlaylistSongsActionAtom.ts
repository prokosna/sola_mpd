import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import type { SongTableKeyType } from "../../../song_table";
import { buildRemovePlaylistSongsCommands } from "../../functions/playlistSongOperations";
import { playlistSongsAtom } from "../atoms/playlistSongsAtom";

export const removePlaylistSongsActionAtom = atom(
	null,
	async (
		get,
		_set,
		params: {
			targetSongs: Song[];
			playlistName: string;
			songTableKeyType: SongTableKeyType;
		},
	) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		const allSongs = get(playlistSongsAtom);
		if (
			mpdClient === undefined ||
			profile === undefined ||
			allSongs === undefined ||
			params.targetSongs.length === 0
		) {
			return;
		}
		const commands = buildRemovePlaylistSongsCommands(
			params.targetSongs,
			allSongs,
			params.playlistName,
			profile,
			params.songTableKeyType,
		);
		await mpdClient.commandBulk(commands);
		showNotification({
			status: "success",
			title: "Songs successfully removed",
			description: `${params.targetSongs.length} songs have been removed from the playlist "${params.playlistName}".`,
		});
	},
);
