import { create } from "@bufbuild/protobuf";
import { PluginRegisterRequestSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";

import {
	buildConnectedPlugin,
	type ConnectPluginResult,
	parsePluginEndpoint,
} from "../functions/pluginConnectionValidation";
import type { PluginService } from "../services/PluginService";

export async function connectPlugin(
	endpoint: string | undefined,
	pluginService: PluginService,
): Promise<ConnectPluginResult> {
	const parsed = parsePluginEndpoint(endpoint);
	if (!parsed.success) {
		return parsed;
	}

	const { host, port } = parsed;
	const req = create(PluginRegisterRequestSchema, { host, port });

	try {
		const resp = await pluginService.register(req);
		return buildConnectedPlugin(host, port, resp.info);
	} catch (e) {
		const errorMessage = e instanceof Error ? e.message : String(e);
		return { success: false, errorMessage };
	}
}
