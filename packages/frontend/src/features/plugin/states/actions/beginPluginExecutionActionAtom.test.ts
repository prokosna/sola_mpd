import { create } from "@bufbuild/protobuf";
import {
	PluginExecuteResponseSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import {
	pluginExecutionLatestResponseAtom,
	pluginExecutionModalOpenAtom,
	pluginExecutionPropsAtom,
} from "../atoms/pluginExecutionAtom";
import { beginPluginExecutionActionAtom } from "./beginPluginExecutionActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const plugin = create(PluginSchema, { host: "localhost", port: 1234 });
const songs = [create(SongSchema, { path: "a.flac" })];

const runningStore = () => {
	const store = createStore();
	store.set(
		pluginExecutionLatestResponseAtom,
		create(PluginExecuteResponseSchema, { progressPercentage: 50 }),
	);
	return store;
};

describe("beginPluginExecutionActionAtom", () => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
	});

	it("opens the modal with the target songs", () => {
		const store = createStore();

		store.set(beginPluginExecutionActionAtom, { plugin, songs });

		expect(store.get(pluginExecutionPropsAtom)).toEqual({ plugin, songs });
		expect(store.get(pluginExecutionModalOpenAtom)).toBe("start");
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("warns and leaves the modal closed while a plugin is running", () => {
		const store = runningStore();

		store.set(beginPluginExecutionActionAtom, { plugin, songs });

		expect(store.get(pluginExecutionModalOpenAtom)).toBe("closed");
		expect(showNotification).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ title: "Previous plugin is still running" }),
		);
	});

	it("warns about a running plugin even without target songs", () => {
		const store = runningStore();

		store.set(beginPluginExecutionActionAtom, { plugin, songs: [] });

		expect(showNotification).toHaveBeenCalledTimes(1);
	});

	it("does nothing without target songs", () => {
		const store = createStore();

		store.set(beginPluginExecutionActionAtom, { plugin, songs: [] });

		expect(store.get(pluginExecutionModalOpenAtom)).toBe("closed");
		expect(showNotification).not.toHaveBeenCalled();
	});
});
