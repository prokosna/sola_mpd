import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { UpdateMode } from "../../../../types/stateTypes";
import { addPluginToState } from "../../functions/pluginRegistration";
import { pluginAtom } from "../atoms/pluginAtom";
import { updatePluginActionAtom } from "./updatePluginActionAtom";

export type RegisterPluginResult =
	| { success: true }
	| { success: false; errorMessage?: string };

export const registerPluginActionAtom = atom(
	null,
	async (
		get,
		set,
		params: {
			pluginToAdd: Plugin;
			parameterValues: ReadonlyMap<string, string>;
		},
	): Promise<RegisterPluginResult> => {
		const pluginState = get(pluginAtom);
		if (pluginState === undefined) {
			return { success: false };
		}

		const result = addPluginToState(
			pluginState,
			params.pluginToAdd,
			params.parameterValues,
		);
		if (!result.success) {
			return result;
		}

		const saved = await set(updatePluginActionAtom, {
			pluginState: result.pluginState,
			mode: UpdateMode.LOCAL_STATE | UpdateMode.PERSIST,
		});
		if (!saved) {
			return { success: false };
		}

		showNotification({
			status: "success",
			title: "Plugin successfully added",
			description: `New plugin "${params.pluginToAdd.info?.name}" has been added.`,
		});
		return { success: true };
	},
);
