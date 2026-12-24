import { create } from "@bufbuild/protobuf";
import type {
	Plugin,
	PluginExecuteResponse,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import {
	PluginExecuteRequestSchema,
	PluginExecuteResponse_Status,
	PluginExecuteResponseSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

export type PluginExecutionCallbacks = {
	onResponse: (resp: PluginExecuteResponse) => void;
	onWarning: (message: string) => void;
	onError: (error: Error) => void;
	onComplete: (resp: PluginExecuteResponse) => void;
};

export function buildPluginExecuteRequest(
	plugin: Plugin,
	songs: Song[],
	parameters: Map<string, string>,
) {
	const requestParameters: { [key: string]: string } = {};
	parameters.forEach((value, key) => {
		requestParameters[key] = value;
	});

	return create(PluginExecuteRequestSchema, {
		host: plugin.host,
		port: plugin.port,
		pluginParameters: plugin.pluginParameters,
		requestParameters,
		songs,
	});
}

export function createPluginExecutionCompleteResponse(
	songCount: number,
): PluginExecuteResponse {
	return create(PluginExecuteResponseSchema, {
		message: `Complete: Total ${songCount} songs`,
		progressPercentage: 100,
		status: PluginExecuteResponse_Status.OK,
	});
}

export function routePluginExecutionResponse(
	resp: PluginExecuteResponse,
	callbacks: PluginExecutionCallbacks,
): void {
	if (resp.status === PluginExecuteResponse_Status.WARN) {
		callbacks.onWarning(resp.message);
	}
	callbacks.onResponse(resp);
}
