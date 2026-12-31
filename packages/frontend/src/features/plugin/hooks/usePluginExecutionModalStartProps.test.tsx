import { create } from "@bufbuild/protobuf";
import {
	PluginInfoSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import type { ReactNode } from "react";
import { EMPTY } from "rxjs";
import { describe, expect, it, vi } from "vitest";

import type { PluginService } from "../services/PluginService";
import { pluginExecutionModalOpenAtom } from "../states/atoms/pluginExecutionAtom";
import { pluginServiceAtom } from "../states/atoms/pluginServiceAtom";
import { usePluginExecutionModalStartProps } from "./usePluginExecutionModalStartProps";

function createWrapper(execute: PluginService["execute"]) {
	const store = createStore();
	store.set(pluginServiceAtom, {
		register: vi.fn(),
		execute,
	});
	const wrapper = ({ children }: { children: ReactNode }) => (
		<Provider store={store}>{children}</Provider>
	);
	return { store, wrapper };
}

describe("usePluginExecutionModalStartProps", () => {
	it("blocks execution and sets errorMessage when a required request parameter is blank", () => {
		const execute = vi.fn();
		const { store, wrapper } = createWrapper(execute);
		const plugin = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, {
				name: "p",
				requiredRequestParameters: ["query"],
			}),
		});
		const songs = [create(SongSchema, { path: "a.flac" })];

		const { result } = renderHook(
			() => usePluginExecutionModalStartProps(plugin, songs),
			{ wrapper },
		);

		act(() => {
			result.current.onParameterChanged("query", "   ");
		});
		act(() => {
			result.current.onExecuted();
		});

		expect(result.current.errorMessage).toBe(
			"Required parameter(s) cannot be empty: query",
		);
		expect(execute).not.toHaveBeenCalled();
		expect(store.get(pluginExecutionModalOpenAtom)).toBe("closed");
	});

	it("executes and switches modal to progress when required request parameters are filled", () => {
		const execute = vi.fn(() => EMPTY);
		const { store, wrapper } = createWrapper(execute);
		const plugin = create(PluginSchema, {
			host: "localhost",
			port: 3001,
			info: create(PluginInfoSchema, {
				name: "p",
				requiredRequestParameters: ["query"],
			}),
		});
		const songs = [create(SongSchema, { path: "a.flac" })];

		const { result } = renderHook(
			() => usePluginExecutionModalStartProps(plugin, songs),
			{ wrapper },
		);

		act(() => {
			result.current.onParameterChanged("query", "jazz");
		});
		act(() => {
			result.current.onExecuted();
		});

		expect(result.current.errorMessage).toBe("");
		expect(execute).toHaveBeenCalledOnce();
		expect(store.get(pluginExecutionModalOpenAtom)).toBe("progress");
	});
});
