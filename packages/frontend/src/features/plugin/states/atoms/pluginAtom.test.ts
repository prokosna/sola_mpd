import { create } from "@bufbuild/protobuf";
import {
	PluginRegisterResponseSchema,
	PluginStateSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoadError } from "../../../error_notification/types/LoadError";
import type { PluginStateRepository } from "../../repositories/PluginStateRepository";
import type { PluginService } from "../../services/PluginService";
import { pluginAtom } from "./pluginAtom";
import { pluginServiceAtom } from "./pluginServiceAtom";
import { pluginStateRepositoryAtom } from "./pluginStateRepositoryAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const raised: unknown[] = [];

beforeEach(() => {
	raised.length = 0;
	// Intercepted: a real unhandled rejection fails the test run.
	vi.spyOn(Promise, "reject").mockImplementation((reason) => {
		raised.push(reason);
		return new Promise<never>(() => {});
	});
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("pluginAtom", () => {
	it("raises one error per unreachable plugin and still loads the list", async () => {
		const store = createStore();
		store.set(pluginStateRepositoryAtom, {
			fetch: async () =>
				create(PluginStateSchema, {
					plugins: [
						{ host: "up", port: 1 },
						{ host: "down", port: 2 },
						{ host: "gone", port: 3 },
					],
				}),
			save: async () => {},
		} as PluginStateRepository);
		store.set(pluginServiceAtom, {
			register: async ({ host }) => {
				if (host !== "up") {
					throw new Error("refused");
				}
				return create(PluginRegisterResponseSchema, {});
			},
		} as Partial<PluginService> as PluginService);
		store.sub(pluginAtom, () => {});

		await flush();

		expect(store.get(pluginAtom)?.plugins).toHaveLength(3);
		expect(raised).toEqual(
			["down:2", "gone:3"].map((address) =>
				expect.objectContaining({
					name: "LoadError",
					title: "Plugin unavailable",
					message: `Could not reach plugin ${address}: refused`,
				}),
			),
		);
	});

	it("wraps fetch failures in LoadError", async () => {
		const cause = new Error("transport failed");
		const store = createStore();
		store.set(pluginStateRepositoryAtom, {
			fetch: async () => {
				throw cause;
			},
			save: () => Promise.resolve(),
		} as PluginStateRepository);
		store.sub(pluginAtom, () => {});

		await flush();

		expect(raised).toHaveLength(1);
		expect(raised[0]).toBeInstanceOf(LoadError);
		expect((raised[0] as LoadError).title).toBe("Could not load plugins");
		expect((raised[0] as LoadError).cause).toBe(cause);
	});
});
