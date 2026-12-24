import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

import type { ContextMenuItem, ContextMenuSection } from "../../context_menu";
import type {
	SongTableColumnView,
	SongTableContextMenuItemParams,
	SongTableKeyType,
} from "../types/songTableTypes";
import { getTargetSongsForContextMenu } from "./songTableKey";

export function getSongTableContextMenuAdd(
	songTableKeyType: SongTableKeyType,
	onAdd: (songs: Song[]) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Add",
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
			onAdd(targetSongs);
		},
	};
}

export function getSongTableContextMenuReplace(
	songTableKeyType: SongTableKeyType,
	onReplace: (songs: Song[]) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Replace",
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
			onReplace(targetSongs);
		},
	};
}

export function getSongTableContextMenuAddToPlaylist(
	songTableKeyType: SongTableKeyType,
	onAddToPlaylist: (songs: Song[]) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Add to Playlist",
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
			onAddToPlaylist(targetSongs);
		},
	};
}

export function getSongTableContextMenuCopy(
	songTableKeyType: SongTableKeyType,
	onCopy: (params: { songs: Song[]; columns: SongTableColumnView[] }) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Copy Text",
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
			onCopy({ songs: targetSongs, columns: params.columns });
		},
	};
}

export function getSongTableContextMenuEditColumns(
	onEditColumns: () => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Edit Columns",
		onClick: () => {
			onEditColumns();
		},
	};
}

export function getSongTableContextMenuResetLayout(
	onResetLayout: () => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Reset Layout",
		onClick: () => {
			onResetLayout();
		},
	};
}

export function getSongTableContextMenuSimilarSongs(
	onShowSimilarSongs: (song: Song) => void,
): ContextMenuItem<SongTableContextMenuItemParams> {
	return {
		name: "Similar Songs",
		onClick: (params?: SongTableContextMenuItemParams) => {
			if (params === undefined) {
				return;
			}
			onShowSimilarSongs(params.clickedSong);
		},
	};
}

export function buildSongTableContextMenuSections(
	itemGroups: ContextMenuItem<SongTableContextMenuItemParams>[][],
): ContextMenuSection<SongTableContextMenuItemParams>[] {
	return itemGroups
		.filter((items) => items.length > 0)
		.map((items) => ({ items }));
}
