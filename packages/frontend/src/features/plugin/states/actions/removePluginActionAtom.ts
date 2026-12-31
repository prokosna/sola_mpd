import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { UpdateMode } from "../../../../types/stateTypes";
import { removePluginFromState } from "../../functions/pluginRegistration";
import { pluginAtom } from "../atoms/pluginAtom";
import { updatePluginActionAtom } from "./updatePluginActionAtom";

export const removePluginActionAtom = atom(
	null,
	async (get, set, plugin: Plugin): Promise<boolean> => {
		const pluginState = get(pluginAtom);
		if (pluginState === undefined) {
			return false;
		}
		const newState = removePluginFromState(
			pluginState,
			plugin.host,
			plugin.port,
		);
		if (newState === undefined) {
			return false;
		}
		const saved = await set(updatePluginActionAtom, {
			pluginState: newState,
			mode: UpdateMode.LOCAL_STATE | UpdateMode.PERSIST,
		});
		if (!saved) {
			return false;
		}
		showNotification({
			status: "success",
			title: "Plugin successfully removed",
			description: `Plugin ${plugin.info?.name} has been removed.`,
		});
		return true;
	},
);
