import { create } from "@bufbuild/protobuf";
import {
	PluginExecuteResponse_Status,
	PluginExecuteResponseSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import {
	buildPluginExecuteRequest,
	createPluginExecutionCompleteResponse,
	routePluginExecutionResponse,
} from "./pluginExecutionRouting";

describe("pluginExecutionRouting", () => {
	describe("buildPluginExecuteRequest", () => {
		it("should build request with plugin host, port, and parameters", () => {
			const plugin = create(PluginSchema, {
				host: "localhost",
				port: 8080,
				pluginParameters: { key1: "val1" },
			});
			const songs = [
				create(SongSchema, { path: "/a.mp3" }),
				create(SongSchema, { path: "/b.mp3" }),
			];
			const parameters = new Map([
				["param1", "value1"],
				["param2", "value2"],
			]);

			const req = buildPluginExecuteRequest(plugin, songs, parameters);

			expect(req.host).toBe("localhost");
			expect(req.port).toBe(8080);
			expect(req.songs).toHaveLength(2);
			expect(req.requestParameters).toEqual({
				param1: "value1",
				param2: "value2",
			});
			expect(req.pluginParameters).toEqual({ key1: "val1" });
		});

		it("should handle empty parameters", () => {
			const plugin = create(PluginSchema, {
				host: "localhost",
				port: 8080,
			});
			const req = buildPluginExecuteRequest(
				plugin,
				[],
				new Map<string, string>(),
			);

			expect(req.songs).toHaveLength(0);
			expect(req.requestParameters).toEqual({});
		});
	});

	describe("createPluginExecutionCompleteResponse", () => {
		it("should create a completion response with correct song count", () => {
			const resp = createPluginExecutionCompleteResponse(42);

			expect(resp.message).toBe("Complete: Total 42 songs");
			expect(resp.progressPercentage).toBe(100);
			expect(resp.status).toBe(PluginExecuteResponse_Status.OK);
		});

		it("should handle zero songs", () => {
			const resp = createPluginExecutionCompleteResponse(0);

			expect(resp.message).toBe("Complete: Total 0 songs");
			expect(resp.progressPercentage).toBe(100);
		});
	});
});

describe("routePluginExecutionResponse", () => {
	it("reports a warning in addition to the response", () => {
		const callbacks = {
			onResponse: vi.fn(),
			onWarning: vi.fn(),
			onError: vi.fn(),
			onComplete: vi.fn(),
		};
		const resp = create(PluginExecuteResponseSchema, {
			status: PluginExecuteResponse_Status.WARN,
			message: "careful",
		});

		routePluginExecutionResponse(resp, callbacks);

		expect(callbacks.onWarning).toHaveBeenCalledWith("careful");
		expect(callbacks.onResponse).toHaveBeenCalledWith(resp);
	});
});
