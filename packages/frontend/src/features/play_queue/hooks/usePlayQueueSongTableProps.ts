import { Plugin_PluginType } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import { type MutableRefObject, useCallback } from "react";

import { COMPONENT_ID_PLAY_QUEUE } from "../../../const/component";
import { useSimilarSongsContextMenuItems } from "../../advanced_search";
import { isGlobalFilterActiveAtom } from "../../global_filter";
import { usePluginContextMenuItems } from "../../plugin";
import {
	SongTableKeyType,
	type SongTableProps,
	setSelectedSongsActionAtom,
	songTableColumnViewAtom,
	useHandleLibraryColumnsUpdated,
	useSongTableContextMenuSections,
} from "../../song_table";
import {
	getPlayQueueContextMenuClear,
	getPlayQueueContextMenuRemove,
} from "../functions/playQueueContextMenuItems";
import { clearQueueActionAtom } from "../states/actions/clearQueueActionAtom";
import { playSongByIdActionAtom } from "../states/actions/playSongByIdActionAtom";
import { removeQueueSongsActionAtom } from "../states/actions/removeQueueSongsActionAtom";
import { reorderQueueActionAtom } from "../states/actions/reorderQueueActionAtom";
import { setIsPlayQueueLoadingActionAtom } from "../states/actions/setIsPlayQueueLoadingActionAtom";
import {
	playQueueUnfilteredCountAtom,
	playQueueVisibleSongsAtom,
} from "../states/atoms/playQueueSongsAtom";
import {
	isPlayQueueLoadingAtom,
	syncPlayQueueLoadingEffectAtom,
} from "../states/atoms/playQueueUiAtom";

export function usePlayQueueSongTableProps(
	songsToAddToPlaylistRef: MutableRefObject<Song[]>,
	setIsPlaylistSelectModalOpen: (open: boolean) => void,
	setIsColumnEditModalOpen: (open: boolean) => void,
): SongTableProps | undefined {
	const songTableKeyType = SongTableKeyType.ID;

	useAtomValue(syncPlayQueueLoadingEffectAtom);
	const isLoading = useAtomValue(isPlayQueueLoadingAtom);
	const songs = useAtomValue(playQueueVisibleSongsAtom);
	const unfilteredSongCount = useAtomValue(playQueueUnfilteredCountAtom);
	const columns = useAtomValue(songTableColumnViewAtom);
	const isGlobalFilterActive = useAtomValue(isGlobalFilterActiveAtom);
	const noRows = {
		isIdle: false,
		message:
			"The queue is empty. Add songs from Browser, Search, or the other views.",
	};
	const setIsPlayQueueLoading = useSetAtom(setIsPlayQueueLoadingActionAtom);
	const onColumnsUpdated = useHandleLibraryColumnsUpdated();
	const setSelectedSongs = useSetAtom(setSelectedSongsActionAtom);
	const removeQueueSongs = useSetAtom(removeQueueSongsActionAtom);
	const clearQueue = useSetAtom(clearQueueActionAtom);
	const reorderQueue = useSetAtom(reorderQueueActionAtom);
	const playSongById = useSetAtom(playSongByIdActionAtom);

	const pluginContextMenuItems = usePluginContextMenuItems(
		Plugin_PluginType.ON_PLAY_QUEUE,
		songTableKeyType,
	);

	const similarSongsContextMenuItems = useSimilarSongsContextMenuItems();

	const contextMenuSections = useSongTableContextMenuSections({
		songTableKeyType,
		hasQueueItems: false,
		sourceSections: [
			[
				getPlayQueueContextMenuRemove(songTableKeyType, removeQueueSongs),
				getPlayQueueContextMenuClear(clearQueue),
			],
		],
		extraSections: [similarSongsContextMenuItems, pluginContextMenuItems],
		songsToAddToPlaylistRef,
		setIsPlaylistSelectModalOpen,
		setIsColumnEditModalOpen,
	});

	const onSongsReordered = useCallback(
		async (orderedSongs: Song[]) => {
			await reorderQueue(orderedSongs);
		},
		[reorderQueue],
	);

	const onSongsSelected = useCallback(
		async (selectedSongs: Song[]) => {
			setSelectedSongs(selectedSongs);
		},
		[setSelectedSongs],
	);

	const onSongDoubleClick = useCallback(
		async (clickedSong: Song) => {
			await playSongById(clickedSong);
		},
		[playSongById],
	);

	const onLoadingCompleted = useCallback(async () => {
		setIsPlayQueueLoading(false);
	}, [setIsPlayQueueLoading]);

	if (songs === undefined || columns === undefined) {
		return undefined;
	}

	return {
		id: COMPONENT_ID_PLAY_QUEUE,
		songTableKeyType: SongTableKeyType.ID,
		songs,
		columns,
		isSortingEnabled: false,
		isReorderingEnabled: !isGlobalFilterActive,
		isGlobalFilterEnabled: true,
		unfilteredSongCount,
		contextMenuSections,
		isLoading,
		noRows,
		scrollToPlayingSong: true,
		onSongsReordered,
		onColumnsUpdated,
		onSongsSelected,
		onSongDoubleClick,
		onLoadingCompleted,
	};
}
