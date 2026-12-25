import type { Plugin_PluginType } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { useAtomValue, useSetAtom } from "jotai";
import type { ContextMenuItem } from "../../context_menu";
import {
	getTargetSongsForContextMenu,
	type SongTableContextMenuItemParams,
	type SongTableKeyType,
} from "../../song_table";
import { filterAvailablePlugins } from "../functions/pluginFiltering";
import { beginPluginExecutionActionAtom } from "../states/actions/beginPluginExecutionActionAtom";
import { pluginAtom } from "../states/atoms/pluginAtom";

export function usePluginContextMenuItems(
	pluginType: Plugin_PluginType,
	songTableKeyType: SongTableKeyType,
): ContextMenuItem<SongTableContextMenuItemParams>[] {
	const pluginState = useAtomValue(pluginAtom);
	const beginPluginExecution = useSetAtom(beginPluginExecutionActionAtom);

	const availablePlugins = filterAvailablePlugins(
		pluginState?.plugins ?? [],
		pluginType,
	);

	return availablePlugins.map((plugin) => ({
		name: plugin.info?.contextMenuTitle ?? "",
		onClick: async (params?: SongTableContextMenuItemParams) => {
			if (params === undefined) {
				return;
			}
			beginPluginExecution({
				plugin,
				songs: getTargetSongsForContextMenu(params, songTableKeyType),
			});
		},
	}));
}
