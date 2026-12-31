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

import { validateRequiredParameters } from "./pluginParameterValidation";

export type PluginRegistrationFailure = {
	host: string;
	port: number;
	error: unknown;
};

export type AddPluginToStateResult =
	| { success: true; pluginState: PluginState }
	| { success: false; errorMessage: string };

export function isPluginEndpointRegistered(
	pluginState: PluginState,
	host: string,
	port: number,
): boolean {
	return pluginState.plugins.some(
		(plugin) => plugin.host === host && plugin.port === port,
	);
}

export function addPluginToState(
	pluginState: PluginState,
	pluginToAdd: Plugin,
	parameterValues: ReadonlyMap<string, string>,
): AddPluginToStateResult {
	if (
		isPluginEndpointRegistered(pluginState, pluginToAdd.host, pluginToAdd.port)
	) {
		return {
			success: false,
			errorMessage: "This plugin endpoint is already registered.",
		};
	}

	const parameterError = validateRequiredParameters(
		pluginToAdd.info?.requiredPluginParameters ?? [],
		parameterValues,
	);
	if (parameterError !== undefined) {
		return { success: false, errorMessage: parameterError };
	}

	const newPlugin = clone(PluginSchema, pluginToAdd);
	parameterValues.forEach((value, key) => {
		newPlugin.pluginParameters[key] = value;
	});

	const newPluginState = clone(PluginStateSchema, pluginState);
	newPluginState.plugins.push(newPlugin);
	return { success: true, pluginState: newPluginState };
}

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
