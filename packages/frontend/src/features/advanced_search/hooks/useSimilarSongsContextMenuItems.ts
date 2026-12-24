import { useAtomValue, useSetAtom } from "jotai";

import type { ContextMenuItem } from "../../context_menu";
import {
	getSongTableContextMenuSimilarSongs,
	type SongTableContextMenuItemParams,
} from "../../song_table";
import { showSimilarSongsActionAtom } from "../states/actions/showSimilarSongsActionAtom";
import { advancedSearchStatsAtom } from "../states/atoms/advancedSearchAtom";

export function useSimilarSongsContextMenuItems(): ContextMenuItem<SongTableContextMenuItemParams>[] {
	const advancedSearchStats = useAtomValue(advancedSearchStatsAtom);
	const showSimilarSongs = useSetAtom(showSimilarSongsActionAtom);

	if (advancedSearchStats === undefined) {
		return [];
	}
	return [getSongTableContextMenuSimilarSongs(showSimilarSongs)];
}
