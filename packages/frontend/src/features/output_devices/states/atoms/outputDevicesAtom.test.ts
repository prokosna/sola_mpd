import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeviceSettingsRepository } from "../../../common";
import { deviceSettingsRepositoryAtom } from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { outputDevicesAsyncAtom, outputDevicesAtom } from "./outputDevicesAtom";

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

describe("outputDevicesAtom", () => {
	it("drops the listed devices and raises the error when a reload fails", async () => {
		let failing = false;
		const profile = create(MpdProfileSchema, { name: "default" });
		const store = createStore();
		store.set(deviceSettingsRepositoryAtom, {
			get: () => undefined,
			set: () => {},
			remove: () => {},
			listKeys: () => [],
		} as DeviceSettingsRepository);
		store.set(setSelectedProfileNameActionAtom, "default");
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, {
				currentProfile: profile,
				profiles: [profile],
			}),
		);
		store.set(mpdClientAtom, {
			command: async () => {
				if (failing) {
					throw new Error("offline");
				}
				return create(MpdResponseSchema, {
					command: { case: "outputs", value: { devices: [{ id: 1 }] } },
				});
			},
		} as Partial<MpdClient> as MpdClient);
		store.sub(outputDevicesAtom, () => {});
		await flush();
		expect(store.get(outputDevicesAtom)).toHaveLength(1);

		failing = true;
		store.set(outputDevicesAsyncAtom);
		await flush();

		expect(store.get(outputDevicesAtom)).toBeUndefined();
		expect(raised).toEqual([
			expect.objectContaining({
				name: "LoadError",
				title: "Could not load output devices",
				notificationId: undefined,
				message: "offline",
			}),
		]);
	});
});
