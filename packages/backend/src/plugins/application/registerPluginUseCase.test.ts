import { create } from "@bufbuild/protobuf";
import {
	PluginRegisterRequestSchema,
	PluginRegisterResponseSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { PluginRegisterRequestWrapperSchema } from "@sola_mpd/shared/src/models/plugin/plugin_wrapper_pb.js";
import { describe, expect, it, vi } from "vitest";
import { registerPluginUseCase } from "./registerPluginUseCase.js";
import { createPluginClient } from "./testHelpers.js";

const createRegisterRequest = (withRequest = true) => {
	return create(PluginRegisterRequestWrapperSchema, {
		request: withRequest
			? create(PluginRegisterRequestSchema, {
					host: "127.0.0.1",
					port: 3001,
				})
			: undefined,
	});
};

describe("registerPluginUseCase", () => {
	it("returns the response wrapper on success", async () => {
		const pluginClient = createPluginClient({
			register: vi
				.fn()
				.mockResolvedValue(create(PluginRegisterResponseSchema, {})),
		});

		const result = await registerPluginUseCase(
			createRegisterRequest(),
			pluginClient,
		);

		expect(pluginClient.register).toHaveBeenCalledTimes(1);
		expect(result.result.case).toBe("response");
	});

	it("returns error wrapper when request is missing", async () => {
		const pluginClient = createPluginClient();

		const result = await registerPluginUseCase(
			createRegisterRequest(false),
			pluginClient,
		);

		expect(pluginClient.register).not.toHaveBeenCalled();
		expect(result.result.case).toBe("error");
	});
});
