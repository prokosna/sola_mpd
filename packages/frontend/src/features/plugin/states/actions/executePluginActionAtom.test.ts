import { create } from "@bufbuild/protobuf";
import {
	PluginExecuteResponse_Status,
	PluginExecuteResponseSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { createStore } from "jotai";
import { Observable } from "rxjs";
import { describe, expect, it } from "vitest";

import type { PluginService } from "../../services/PluginService";
import {
	pluginExecutionLatestResponseAtom,
	pluginExecutionWarningLogsAtom,
} from "../atoms/pluginExecutionAtom";
import { pluginServiceAtom } from "../atoms/pluginServiceAtom";
import { executePluginActionAtom } from "./executePluginActionAtom";

describe("executePluginActionAtom", () => {
	it("records warnings and the final response", () => {
		const store = createStore();
		store.set(pluginServiceAtom, {
			execute: () =>
				new Observable((subscriber) => {
					subscriber.next(
						create(PluginExecuteResponseSchema, {
							status: PluginExecuteResponse_Status.WARN,
							message: "careful",
						}),
					);
					subscriber.complete();
				}),
		} as unknown as PluginService);

		store.set(executePluginActionAtom, {
			plugin: create(PluginSchema, { host: "h", port: 1 }),
			songs: [],
			parameters: new Map(),
		});

		expect(store.get(pluginExecutionWarningLogsAtom)).toHaveLength(1);
		expect(store.get(pluginExecutionLatestResponseAtom)).toMatchObject({
			status: PluginExecuteResponse_Status.OK,
		});
	});
});
