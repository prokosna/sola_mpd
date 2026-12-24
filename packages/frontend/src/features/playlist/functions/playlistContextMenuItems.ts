import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

import type { ContextMenuItem } from "../../context_menu";
import { getTargetSongsForContextMenu } from "../../song_table/functions/songTableKey";
import type {
	SongTableContextMenuItemParams,
	SongTableKeyType,
} from "../../song_table/types/songTableTypes";

export function getSongTableContextMenuRemove(
	songTableKeyType: SongTableKeyType,
	playlistName: string,
	onRemove: (params: {
		targetSongs: Song[];
		playlistName: string;
		songTableKeyType: SongTableKeyType;
	}) => void,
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
			onRemove({ targetSongs, playlistName, songTableKeyType });
		},
	};
}

export function getSongTableContextMenuClear(
	playlistName: string,
	onClear: (playlistName: string) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Clear",
		onClick: () => {
			onClear(playlistName);
		},
	};
}

export function getSongTableContextMenuDropDuplicates(
	playlistName: string,
	onDropDuplicates: (params: {
		sortedSongs: Song[];
		playlistName: string;
	}) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Drop Duplicates",
		onClick: (params?: SongTableContextMenuItemParams) => {
			if (params === undefined) {
				return;
			}
			if (params.sortedSongs.length === 0) {
				return;
			}
			onDropDuplicates({ sortedSongs: params.sortedSongs, playlistName });
		},
	};
}
