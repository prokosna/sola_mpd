import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

import type { ContextMenuItem } from "../../context_menu";
import { getTargetSongsForContextMenu } from "../../song_table/functions/songTableKey";
import type {
	SongTableContextMenuItemParams,
	SongTableKeyType,
} from "../../song_table/types/songTableTypes";

export function getPlayQueueContextMenuRemove(
	songTableKeyType: SongTableKeyType,
	onRemove: (targetSongs: Song[]) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Remove",
		onClick: (params?: SongTableContextMenuItemParams) => {
			if (params === undefined) {
				return;
			}
			const targetSongs = getTargetSongsForContextMenu(
				params,
				songTableKeyType,
			);
			if (targetSongs.length === 0) {
				return;
			}
			onRemove(targetSongs);
		},
	};
}

export function getPlayQueueContextMenuClear(
	onClear: () => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Clear",
		onClick: (params?: SongTableContextMenuItemParams) => {
			if (params === undefined) {
				return;
			}
			onClear();
		},
	};
}
