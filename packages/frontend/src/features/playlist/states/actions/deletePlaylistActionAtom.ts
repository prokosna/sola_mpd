import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { buildDeletePlaylistCommand } from "../../functions/playlistSongOperations";
import { selectedPlaylistAtom } from "../atoms/playlistAtom";
import { setSelectedPlaylistActionAtom } from "./setSelectedPlaylistActionAtom";

export const deletePlaylistActionAtom = atom(
	null,
	async (get, set, playlistName: string) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		if (mpdClient === undefined || profile === undefined) {
			return;
		}
		if (get(selectedPlaylistAtom)?.name === playlistName) {
			set(setSelectedPlaylistActionAtom, undefined);
		}
		const command = buildDeletePlaylistCommand(playlistName, profile);
		await mpdClient.command(command);
		showNotification({
			status: "success",
			title: "Playlist successfully deleted",
			description: `Playlist "${playlistName}" has been deleted.`,
		});
	},
);
