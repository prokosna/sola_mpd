import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { convertSongsToTsv } from "../../functions/songTableClipboard";
import type { SongTableColumnView } from "../../types/songTableTypes";
import { clipboardAtom } from "../atoms/clipboardAtom";

export const copySongsToClipboardActionAtom = atom(
	null,
	async (
		get,
		_set,
		params: { songs: Song[]; columns: SongTableColumnView[] },
	) => {
		try {
			const clipboard = get(clipboardAtom);
			await clipboard.writeText(
				convertSongsToTsv(params.songs, params.columns),
			);
		} catch (error) {
			showNotification({
				status: "error",
				title: "Failed to copy songs",
				description: String(error),
			});
			return;
		}
		showNotification({
			status: "success",
			title: "Copied songs",
			description: `${params.songs.length} songs have been copied to the clipboard.`,
		});
	},
);
