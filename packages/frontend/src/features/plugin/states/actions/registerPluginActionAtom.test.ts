import { create } from "@bufbuild/protobuf";
import {
	type Plugin,
	PluginInfoSchema,
	PluginSchema,
	PluginStateSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { PluginStateRepository } from "../../repositories/PluginStateRepository";
import { pluginAsyncAtom } from "../atoms/pluginAtom";
import { pluginStateRepositoryAtom } from "../atoms/pluginStateRepositoryAtom";
import { registerPluginActionAtom } from "./registerPluginActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

function setup(
	save: PluginStateRepository["save"],
	initialPlugins: Plugin[] = [],
) {
	const store = createStore();
	store.set(pluginStateRepositoryAtom, { fetch: vi.fn(), save });
	store.set(
		pluginAsyncAtom,
		create(PluginStateSchema, { plugins: initialPlugins }),
	);
	return store;
}

describe("registerPluginActionAtom", () => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	it("persists the new plugin, updates state, and notifies success", async () => {
		const save = vi.fn(async () => {});
		const store = setup(save);
		const pluginToAdd = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, {
				name: "p",
				requiredPluginParameters: ["token"],
			}),
		});

		const result = await store.set(registerPluginActionAtom, {
			pluginToAdd,
			parameterValues: new Map([["token", "secret"]]),
		});

		expect(result).toEqual({ success: true });
		expect(save).toHaveBeenCalledOnce();
		expect(store.get(pluginAsyncAtom)).toMatchObject({
			plugins: [
				{
					host: "localhost",
					port: 3001,
					pluginParameters: { token: "secret" },
				},
			],
		});
		expect(showNotification).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ status: "success" }),
		);
	});

	it("rejects duplicate host:port without saving or notifying", async () => {
		const save = vi.fn(async () => {});
		const existing = create(PluginSchema, { host: "localhost", port: 3001 });
		const store = setup(save, [existing]);
		const pluginToAdd = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, { name: "p" }),
		});

		const result = await store.set(registerPluginActionAtom, {
			pluginToAdd,
			parameterValues: new Map(),
		});

		expect(result).toEqual({
			success: false,
			errorMessage: "This plugin endpoint is already registered.",
		});
		expect(save).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("rejects empty required parameters without saving or notifying", async () => {
		const save = vi.fn(async () => {});
		const store = setup(save);
		const pluginToAdd = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, {
				name: "p",
				requiredPluginParameters: ["token"],
			}),
		});

		const result = await store.set(registerPluginActionAtom, {
			pluginToAdd,
			parameterValues: new Map([["token", "  "]]),
		});

		expect(result).toEqual({
			success: false,
			errorMessage: "Required parameter(s) cannot be empty: token",
		});
		expect(save).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("returns failure with only the error notification when save fails", async () => {
		const save = vi.fn(async () => Promise.reject(new Error("boom")));
		const store = setup(save);
		const pluginToAdd = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, { name: "p" }),
		});

		const result = await store.set(registerPluginActionAtom, {
			pluginToAdd,
			parameterValues: new Map(),
		});

		expect(result).toEqual({ success: false });
		expect(showNotification).toHaveBeenCalledTimes(1);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ status: "error" }),
		);
	});
});
