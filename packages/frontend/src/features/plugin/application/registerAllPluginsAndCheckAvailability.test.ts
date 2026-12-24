import { create } from "@bufbuild/protobuf";
import {
	type Plugin,
	PluginInfoSchema,
	type PluginRegisterResponse,
	PluginRegisterResponseSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { PluginService } from "../services/PluginService";
import { registerAllPluginsAndCheckAvailability } from "./registerAllPluginsAndCheckAvailability";

function createPlugin(host: string, port: number): Plugin {
	return create(PluginSchema, { host, port });
}

function createMockPluginService(
	registerFn: PluginService["register"],
): PluginService {
	return {
		register: registerFn,
		execute: vi.fn() as unknown as PluginService["execute"],
	};
}

describe("registerAllPluginsAndCheckAvailability", () => {
	it("should register all plugins and return updated list", async () => {
		const info = create(PluginInfoSchema, { name: "TestPlugin" });
		let callCount = 0;
		const service = createMockPluginService(
			async (): Promise<PluginRegisterResponse> => {
				callCount++;
				if (callCount === 1) {
					return create(PluginRegisterResponseSchema, { info });
				}
				throw new Error("fail");
			},
		);

		const plugins = [createPlugin("host1", 8080), createPlugin("host2", 9090)];

		const results = await registerAllPluginsAndCheckAvailability(
			plugins,
			service,
		);

		expect(results).toHaveLength(2);
		expect(results[0].isAvailable).toBe(true);
		expect(results[1].isAvailable).toBe(false);
	});

	it("should return empty array for empty plugins", async () => {
		const service = createMockPluginService(async () =>
			create(PluginRegisterResponseSchema, {}),
		);

		const results = await registerAllPluginsAndCheckAvailability([], service);

		expect(results).toHaveLength(0);
	});
});
