import { create } from "@bufbuild/protobuf";
import {
	PluginExecuteResponse_Status,
	PluginExecuteResponseSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import {
	PluginExecuteRequestWrapperSchema,
	type PluginExecuteResponseWrapper,
} from "@sola_mpd/shared/src/models/plugin/plugin_wrapper_pb.js";
import { describe, expect, it, vi } from "vitest";
import { executePluginUseCase } from "./executePluginUseCase.js";
import { createPluginClient } from "./testHelpers.js";

const createExecuteRequest = (withRequest = true) => {
	return create(PluginExecuteRequestWrapperSchema, {
		request: withRequest
			? {
					host: "127.0.0.1",
					port: 3001,
					pluginParameters: {},
					requestParameters: {},
					songs: [],
				}
			: undefined,
		callbackEvent: "plugin:callback",
	});
};

async function collect(
	generator: AsyncGenerator<[string, PluginExecuteResponseWrapper]>,
): Promise<Array<[string, PluginExecuteResponseWrapper]>> {
	const results: Array<[string, PluginExecuteResponseWrapper]> = [];
	for await (const item of generator) {
		results.push(item);
	}
	return results;
}

async function* streamResponses() {
	yield create(PluginExecuteResponseSchema, {
		message: "running",
		progressPercentage: 50,
		status: PluginExecuteResponse_Status.OK,
	});
}

describe("executePluginUseCase", () => {
	it("yields response and completion", async () => {
		const pluginClient = createPluginClient({
			execute: vi.fn().mockReturnValue(streamResponses()),
		});

		const result = await collect(
			executePluginUseCase(createExecuteRequest(), pluginClient),
		);

		expect(pluginClient.execute).toHaveBeenCalledTimes(1);
		expect(result).toHaveLength(2);
		expect(result[0][0]).toBe("plugin:callback");
		expect(result[1][0]).toBe("plugin:callback");

		expect(result[0][1].result.case).toBe("response");
		expect(result[1][1].result.case).toBe("complete");
	});

	it("yields error when execution fails", async () => {
		const pluginClient = createPluginClient({
			execute: vi.fn().mockReturnValue({
				[Symbol.asyncIterator]: () => ({
					next: async () => {
						throw new Error("execute failed");
					},
				}),
			}),
		});

		const result = await collect(
			executePluginUseCase(createExecuteRequest(), pluginClient),
		);

		expect(result).toHaveLength(1);
		const decoded = result[0][1];
		expect(decoded.result.case).toBe("error");
		if (decoded.result.case !== "error") {
			throw new Error("Unexpected result case");
		}
		expect(decoded.result.value).toContain("execute failed");
	});

	it("forwards AbortSignal and stops without yielding error when aborted", async () => {
		const controller = new AbortController();
		const pluginClient = createPluginClient({
			execute: vi.fn((_req, signal) => ({
				async *[Symbol.asyncIterator]() {
					controller.abort();
					if (signal?.aborted) {
						throw new DOMException("Aborted", "AbortError");
					}
					yield create(PluginExecuteResponseSchema, {
						message: "unreachable",
						progressPercentage: 100,
						status: PluginExecuteResponse_Status.OK,
					});
				},
			})),
		});

		const result = await collect(
			executePluginUseCase(
				createExecuteRequest(),
				pluginClient,
				controller.signal,
			),
		);

		expect(pluginClient.execute).toHaveBeenCalledWith(
			expect.anything(),
			controller.signal,
		);
		expect(result).toEqual([]);
	});

	it("returns immediately without invoking pluginClient when already aborted", async () => {
		const controller = new AbortController();
		controller.abort();
		const pluginClient = createPluginClient();

		const result = await collect(
			executePluginUseCase(
				createExecuteRequest(),
				pluginClient,
				controller.signal,
			),
		);

		expect(pluginClient.execute).not.toHaveBeenCalled();
		expect(result).toEqual([]);
	});
});
