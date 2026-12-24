import { create } from "@bufbuild/protobuf";
import type {
	Plugin,
	PluginInfo,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { PluginSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";

export function validateIpAndPort(input: string): boolean {
	const pattern = /^([^:]+):(\d+)$/;
	const match = input.match(pattern);
	if (match) {
		const port = Number.parseInt(match[2], 10);
		return port >= 0 && port <= 65535;
	}
	return false;
}

export type ConnectPluginResult =
	| { success: true; plugin: Plugin }
	| { success: false; errorMessage: string };

export type ParsePluginEndpointResult =
	| { success: true; host: string; port: number }
	| { success: false; errorMessage: string };

export function parsePluginEndpoint(
	endpoint: string | undefined,
): ParsePluginEndpointResult {
	if (endpoint === undefined) {
		return { success: false, errorMessage: "Endpoint is required." };
	}
	if (!validateIpAndPort(endpoint)) {
		return {
			success: false,
			errorMessage: "Endpoint must be in the format: [IP]:[PORT]",
		};
	}

	const [host, port] = endpoint.split(":");
	return { success: true, host, port: Number(port) };
}

export function buildConnectedPlugin(
	host: string,
	port: number,
	info: PluginInfo | undefined,
): ConnectPluginResult {
	if (info === undefined) {
		return {
			success: false,
			errorMessage: "Plugin implementation is incorrect: info is undefined.",
		};
	}
	return {
		success: true,
		plugin: create(PluginSchema, { host, port, info, isAvailable: true }),
	};
}
