import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { buildRemoveQueueSongsCommands } from "../../functions/playQueueSongOperations";

export const removeQueueSongsActionAtom = atom(
	null,
	async (get, _set, songs: Song[]) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		if (
			mpdClient === undefined ||
			profile === undefined ||
			songs.length === 0
		) {
			return;
		}
		const commands = buildRemoveQueueSongsCommands(songs, profile);
		await mpdClient.commandBulk(commands);
		showNotification({
			status: "success",
			title: "Songs successfully removed",
			description: `${songs.length} songs have been removed from the play queue.`,
		});
	},
);
