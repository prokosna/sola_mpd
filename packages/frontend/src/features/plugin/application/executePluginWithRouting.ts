import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

import {
	buildPluginExecuteRequest,
	createPluginExecutionCompleteResponse,
	type PluginExecutionCallbacks,
	routePluginExecutionResponse,
} from "../functions/pluginExecutionRouting";
import type { PluginService } from "../services/PluginService";

export function executePluginWithRouting(
	plugin: Plugin,
	songs: Song[],
	parameters: Map<string, string>,
	pluginService: PluginService,
	callbacks: PluginExecutionCallbacks,
): void {
	const req = buildPluginExecuteRequest(plugin, songs, parameters);

	const observable = pluginService.execute(req);
	observable.subscribe({
		next: (resp) => routePluginExecutionResponse(resp, callbacks),
		error: (err) => {
			const e = err instanceof Error ? err : new Error(String(err));
			callbacks.onError(e);
		},
		complete: () => {
			callbacks.onComplete(createPluginExecutionCompleteResponse(songs.length));
		},
	});
}
