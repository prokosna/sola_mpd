import { clone } from "@bufbuild/protobuf";
import type {
	Plugin,
	PluginInfo,
	PluginState,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import {
	PluginSchema,
	PluginStateSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";

export type PluginRegistrationFailure = {
	host: string;
	port: number;
	error: unknown;
};

// A plugin that does not report its info keeps the previous one but is unavailable.
export function buildRegisteredPlugin(
	plugin: Plugin,
	info: PluginInfo | undefined,
): Plugin {
	const newPlugin = clone(PluginSchema, plugin);
	newPlugin.isAvailable = false;
	if (info !== undefined) {
		newPlugin.info = info;
		newPlugin.isAvailable = true;
	}
	return newPlugin;
}

export function removePluginFromState(
	pluginState: PluginState,
	host: string,
	port: number,
): PluginState | undefined {
	const index = pluginState.plugins.findIndex(
		(v) => v.host === host && v.port === port,
	);
	if (index < 0) {
		return undefined;
	}
	const newState = clone(PluginStateSchema, pluginState);
	newState.plugins.splice(index, 1);
	return newState;
}
