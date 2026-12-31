import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { useSetAtom } from "jotai";
import { useCallback } from "react";

import { removePluginActionAtom } from "../states/actions/removePluginActionAtom";

export function useHandlePluginRemoved(plugin: Plugin) {
	const removePlugin = useSetAtom(removePluginActionAtom);

	return useCallback(async () => {
		await removePlugin(plugin);
	}, [plugin, removePlugin]);
}
