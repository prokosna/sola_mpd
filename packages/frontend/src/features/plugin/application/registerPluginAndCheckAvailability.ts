import { create } from "@bufbuild/protobuf";
import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { PluginRegisterRequestSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";

import {
	buildRegisteredPlugin,
	type PluginRegistrationFailure,
} from "../functions/pluginRegistration";
import type { PluginService } from "../services/PluginService";

export async function registerPluginAndCheckAvailability(
	plugin: Plugin,
	pluginService: PluginService,
	onFailure?: (failure: PluginRegistrationFailure) => void,
): Promise<Plugin> {
	const req = create(PluginRegisterRequestSchema, {
		host: plugin.host,
		port: plugin.port,
	});

	try {
		const resp = await pluginService.register(req);
		return buildRegisteredPlugin(plugin, resp.info);
	} catch (e) {
		console.error(e);
		onFailure?.({ host: plugin.host, port: plugin.port, error: e });
		return buildRegisteredPlugin(plugin, undefined);
	}
}
