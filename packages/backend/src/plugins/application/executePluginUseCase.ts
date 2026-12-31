import { create } from "@bufbuild/protobuf";
import {
	type PluginExecuteRequestWrapper,
	type PluginExecuteResponseWrapper,
	PluginExecuteResponseWrapperSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_wrapper_pb.js";
import { toErrorMessage } from "../../utils/errorUtils.js";
import type { PluginClient } from "../services/PluginClient.js";

export const executePluginUseCase = async function* (
	req: PluginExecuteRequestWrapper,
	pluginClient: PluginClient,
	signal?: AbortSignal,
): AsyncGenerator<[string, PluginExecuteResponseWrapper]> {
	const callbackEvent = req.callbackEvent;
	if (signal?.aborted) {
		return;
	}

	try {
		const request = req.request;
		if (request === undefined) {
			throw new Error("Invalid PluginExecutionRequest: undefined");
		}

		for await (const response of pluginClient.execute(request, signal)) {
			yield [
				callbackEvent,
				create(PluginExecuteResponseWrapperSchema, {
					result: {
						case: "response",
						value: response,
					},
				}),
			];
		}

		yield [
			callbackEvent,
			create(PluginExecuteResponseWrapperSchema, {
				result: {
					case: "complete",
					value: true,
				},
			}),
		];
	} catch (err) {
		if (signal?.aborted) {
			return;
		}
		yield [
			callbackEvent,
			create(PluginExecuteResponseWrapperSchema, {
				result: {
					case: "error",
					value: toErrorMessage(err),
				},
			}),
		];
	}
};
