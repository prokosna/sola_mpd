import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { addSongsToQueue } from "../../application/addSongsToQueue";

export const addSongsToQueueActionAtom = atom(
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
		await addSongsToQueue(mpdClient, songs, profile);
		showNotification({
			status: "success",
			title: "Added songs to queue",
			description: `${songs.length} songs have been added to the play queue.`,
		});
	},
);
