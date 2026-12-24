import { create } from "@bufbuild/protobuf";
import {
	type Plugin,
	PluginInfoSchema,
	PluginSchema,
	PluginStateSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { describe, expect, it } from "vitest";
import {
	buildRegisteredPlugin,
	removePluginFromState,
} from "./pluginRegistration";

function createPlugin(host: string, port: number): Plugin {
	return create(PluginSchema, { host, port });
}

describe("pluginRegistration", () => {
	describe("removePluginFromState", () => {
		it("should remove a plugin by host and port", () => {
			const pluginState = create(PluginStateSchema, {
				plugins: [createPlugin("host1", 8080), createPlugin("host2", 9090)],
			});

			const result = removePluginFromState(pluginState, "host1", 8080);
			expect(result).toBeDefined();
			expect(result?.plugins).toHaveLength(1);
			expect(result?.plugins[0].host).toBe("host2");
		});

		it("should return undefined when plugin not found", () => {
			const pluginState = create(PluginStateSchema, {
				plugins: [createPlugin("host1", 8080)],
			});

			const result = removePluginFromState(pluginState, "nonexistent", 9999);
			expect(result).toBeUndefined();
		});

		it("should not mutate the original state", () => {
			const pluginState = create(PluginStateSchema, {
				plugins: [createPlugin("host1", 8080)],
			});

			removePluginFromState(pluginState, "host1", 8080);
			expect(pluginState.plugins).toHaveLength(1);
		});
	});
});

describe("buildRegisteredPlugin", () => {
	const plugin = create(PluginSchema, {
		host: "h",
		port: 1,
		isAvailable: true,
	});

	it("is available only when the info is reported", () => {
		expect(buildRegisteredPlugin(plugin, undefined).isAvailable).toBe(false);
		expect(
			buildRegisteredPlugin(plugin, create(PluginInfoSchema, {})).isAvailable,
		).toBe(true);
	});
});
