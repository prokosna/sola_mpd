import { create } from "@bufbuild/protobuf";
import { MantineProvider } from "@mantine/core";
import { PluginSchema } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { fireEvent, render, screen } from "@testing-library/react";
import { createStore } from "jotai";
import { Provider } from "jotai/react";
import { beforeEach, describe, expect, it } from "vitest";

import {
	pluginExecutionModalOpenAtom,
	pluginExecutionPropsAtom,
} from "../states/atoms/pluginExecutionAtom";
import { PluginExecutionIndicator } from "./PluginExecutionIndicator";

describe("PluginExecutionIndicator", () => {
	beforeEach(() => {
		document.body.innerHTML = "";
	});

	it("renders nothing when no plugin execution is active", () => {
		const store = createStore();
		render(
			<MantineProvider>
				<Provider store={store}>
					<PluginExecutionIndicator />
				</Provider>
			</MantineProvider>,
		);

		expect(
			screen.queryByRole("button", { name: "Show plugin execution progress" }),
		).toBeNull();
	});

	it("renders an accessible button that opens the execution progress modal", () => {
		const store = createStore();
		store.set(pluginExecutionPropsAtom, {
			plugin: create(PluginSchema, { host: "localhost", port: 8080 }),
			songs: [],
		});

		render(
			<MantineProvider>
				<Provider store={store}>
					<PluginExecutionIndicator />
				</Provider>
			</MantineProvider>,
		);

		const button = screen.getByRole("button", {
			name: "Show plugin execution progress",
		});
		fireEvent.click(button);

		expect(store.get(pluginExecutionModalOpenAtom)).toBe("progress");
	});
});
