import { create } from "@bufbuild/protobuf";
import {
	type Plugin,
	PluginInfoSchema,
	PluginRegisterResponseSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { PluginService } from "../services/PluginService";
import { registerPluginAndCheckAvailability } from "./registerPluginAndCheckAvailability";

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

describe("registerPluginAndCheckAvailability", () => {
	it("should mark plugin as available when registration succeeds with info", async () => {
		const info = create(PluginInfoSchema, { name: "TestPlugin" });
		const service = createMockPluginService(async () =>
			create(PluginRegisterResponseSchema, { info }),
		);
		const plugin = createPlugin("localhost", 8080);

		const result = await registerPluginAndCheckAvailability(plugin, service);

		expect(result.isAvailable).toBe(true);
		expect(result.info).toEqual(info);
		expect(result.host).toBe("localhost");
		expect(result.port).toBe(8080);
	});

	it("should mark plugin as unavailable when registration returns no info", async () => {
		const service = createMockPluginService(async () =>
			create(PluginRegisterResponseSchema, {}),
		);
		const plugin = createPlugin("localhost", 8080);

		const result = await registerPluginAndCheckAvailability(plugin, service);

		expect(result.isAvailable).toBe(false);
		expect(result.info).toBeUndefined();
	});

	it("should mark plugin as unavailable when registration throws", async () => {
		const service = createMockPluginService(async () => {
			throw new Error("Connection refused");
		});
		const plugin = createPlugin("localhost", 9999);

		const result = await registerPluginAndCheckAvailability(plugin, service);

		expect(result.isAvailable).toBe(false);
	});

	it("invokes onFailure with the host/port/error when registration throws", async () => {
		const err = new Error("Connection refused");
		const service = createMockPluginService(async () => {
			throw err;
		});
		const plugin = createPlugin("plug.local", 9999);
		const onFailure = vi.fn();

		await registerPluginAndCheckAvailability(plugin, service, onFailure);

		expect(onFailure).toHaveBeenCalledTimes(1);
		expect(onFailure).toHaveBeenCalledWith({
			host: "plug.local",
			port: 9999,
			error: err,
		});
	});

	it("does not invoke onFailure when registration succeeds with no info", async () => {
		const service = createMockPluginService(async () =>
			create(PluginRegisterResponseSchema, {}),
		);
		const onFailure = vi.fn();
		await registerPluginAndCheckAvailability(
			createPlugin("a", 1),
			service,
			onFailure,
		);
		expect(onFailure).not.toHaveBeenCalled();
	});
});
