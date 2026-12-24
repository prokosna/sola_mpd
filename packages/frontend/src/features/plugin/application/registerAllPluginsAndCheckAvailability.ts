import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";

import type { PluginRegistrationFailure } from "../functions/pluginRegistration";
import type { PluginService } from "../services/PluginService";
import { registerPluginAndCheckAvailability } from "./registerPluginAndCheckAvailability";

export async function registerAllPluginsAndCheckAvailability(
	plugins: readonly Plugin[],
	pluginService: PluginService,
	onFailure?: (failure: PluginRegistrationFailure) => void,
): Promise<Plugin[]> {
	return Promise.all(
		plugins.map((plugin) =>
			registerPluginAndCheckAvailability(plugin, pluginService, onFailure),
		),
	);
}
