import { create } from "@bufbuild/protobuf";
import {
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
import { removePluginActionAtom } from "./removePluginActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const plugin = create(PluginSchema, {
	host: "localhost",
	port: 1234,
	info: create(PluginInfoSchema, { name: "subsonic" }),
});

function setup(save: PluginStateRepository["save"], plugins = [plugin]) {
	const store = createStore();
	store.set(pluginStateRepositoryAtom, { fetch: vi.fn(), save });
	store.set(pluginAsyncAtom, create(PluginStateSchema, { plugins }));
	return store;
}

describe("removePluginActionAtom", () => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	it("removes the plugin, persists state, and notifies success", async () => {
		const save = vi.fn(async () => {});
		const store = setup(save);

		const removed = await store.set(removePluginActionAtom, plugin);

		expect(removed).toBe(true);
		expect(save).toHaveBeenCalledOnce();
		expect(store.get(pluginAsyncAtom)).toMatchObject({ plugins: [] });
		expect(showNotification).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ status: "success" }),
		);
	});

	it("returns false without saving or notifying when the plugin is missing", async () => {
		const save = vi.fn(async () => {});
		const store = setup(save, []);

		const removed = await store.set(removePluginActionAtom, plugin);

		expect(removed).toBe(false);
		expect(save).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("returns false and shows only error notification when save fails", async () => {
		const save = vi.fn(async () => Promise.reject(new Error("boom")));
		const store = setup(save);

		const removed = await store.set(removePluginActionAtom, plugin);

		expect(removed).toBe(false);
		expect(showNotification).toHaveBeenCalledTimes(1);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ status: "error" }),
		);
	});
});
