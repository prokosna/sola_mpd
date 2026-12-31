import { create } from "@bufbuild/protobuf";
import {
	type Plugin,
	PluginInfoSchema,
	PluginSchema,
	PluginStateSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { describe, expect, it } from "vitest";
import {
	addPluginToState,
	buildRegisteredPlugin,
	isPluginEndpointRegistered,
	removePluginFromState,
} from "./pluginRegistration";

function createPlugin(host: string, port: number): Plugin {
	return create(PluginSchema, { host, port });
}

describe("pluginRegistration", () => {
	describe("isPluginEndpointRegistered", () => {
		it("matches plugins by both host and port", () => {
			const pluginState = create(PluginStateSchema, {
				plugins: [createPlugin("host1", 8080)],
			});

			expect(isPluginEndpointRegistered(pluginState, "host1", 8080)).toBe(true);
			expect(isPluginEndpointRegistered(pluginState, "host1", 9090)).toBe(
				false,
			);
			expect(isPluginEndpointRegistered(pluginState, "host2", 8080)).toBe(
				false,
			);
		});
	});

	describe("addPluginToState", () => {
		it("rejects a duplicate host:port endpoint", () => {
			const existing = createPlugin("localhost", 3001);
			const pluginState = create(PluginStateSchema, {
				plugins: [existing],
			});
			const pluginToAdd = create(PluginSchema, {
				host: "localhost",
				port: 3001,
				info: create(PluginInfoSchema, { name: "subsonic" }),
			});

			const result = addPluginToState(pluginState, pluginToAdd, new Map());

			expect(result).toEqual({
				success: false,
				errorMessage: "This plugin endpoint is already registered.",
			});
		});

		it("rejects missing or whitespace-only required parameters", () => {
			const pluginState = create(PluginStateSchema, {});
			const pluginToAdd = create(PluginSchema, {
				host: "localhost",
				port: 3001,
				info: create(PluginInfoSchema, {
					name: "subsonic",
					requiredPluginParameters: ["token"],
				}),
			});

			const result = addPluginToState(
				pluginState,
				pluginToAdd,
				new Map([["token", "   "]]),
			);

			expect(result).toEqual({
				success: false,
				errorMessage: "Required parameter(s) cannot be empty: token",
			});
		});

		it("clones inputs and appends the new plugin with parameters", () => {
			const pluginState = create(PluginStateSchema, {});
			const pluginToAdd = create(PluginSchema, {
				host: "localhost",
				port: 3001,
				info: create(PluginInfoSchema, {
					name: "subsonic",
					requiredPluginParameters: ["token"],
				}),
			});

			const result = addPluginToState(
				pluginState,
				pluginToAdd,
				new Map([["token", "secret"]]),
			);

			expect(result.success).toBe(true);
			if (result.success) {
				expect(result.pluginState.plugins).toHaveLength(1);
				expect(result.pluginState.plugins[0].pluginParameters).toEqual({
					token: "secret",
				});
			}
			expect(pluginState.plugins).toHaveLength(0);
			expect(pluginToAdd.pluginParameters).toEqual({});
		});
	});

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
