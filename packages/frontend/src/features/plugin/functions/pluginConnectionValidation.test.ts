import { create } from "@bufbuild/protobuf";
import { PluginInfoSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { describe, expect, it } from "vitest";
import {
	buildConnectedPlugin,
	parsePluginEndpoint,
	validateIpAndPort,
} from "./pluginConnectionValidation";

describe("pluginConnectionValidation", () => {
	describe("validateIpAndPort", () => {
		it("should accept valid host:port", () => {
			expect(validateIpAndPort("localhost:8080")).toBe(true);
			expect(validateIpAndPort("192.168.1.1:443")).toBe(true);
			expect(validateIpAndPort("my-server:1234")).toBe(true);
			expect(validateIpAndPort("host:0")).toBe(true);
			expect(validateIpAndPort("host:65535")).toBe(true);
		});

		it("should reject missing port", () => {
			expect(validateIpAndPort("localhost")).toBe(false);
		});

		it("should reject empty port", () => {
			expect(validateIpAndPort("127.0.0.1:")).toBe(false);
		});

		it("should reject port out of range", () => {
			expect(validateIpAndPort("server:70000")).toBe(false);
		});

		it("should reject empty string", () => {
			expect(validateIpAndPort("")).toBe(false);
		});

		it("should reject port-only input", () => {
			expect(validateIpAndPort(":8080")).toBe(false);
		});
	});
});

describe("parsePluginEndpoint", () => {
	it("splits a valid endpoint", () => {
		expect(parsePluginEndpoint("localhost:3000")).toEqual({
			success: true,
			host: "localhost",
			port: 3000,
		});
	});

	it("rejects a missing or malformed endpoint", () => {
		expect(parsePluginEndpoint(undefined).success).toBe(false);
		expect(parsePluginEndpoint("localhost").success).toBe(false);
	});
});

describe("buildConnectedPlugin", () => {
	it("requires the plugin info", () => {
		expect(buildConnectedPlugin("h", 1, undefined).success).toBe(false);
		expect(
			buildConnectedPlugin("h", 1, create(PluginInfoSchema, {})),
		).toMatchObject({ success: true, plugin: { isAvailable: true } });
	});
});
