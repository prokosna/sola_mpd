import { create } from "@bufbuild/protobuf";
import {
	type MpdProfile,
	MpdProfileSchema,
	type MpdProfileState,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DeviceSettingsRepository } from "../../../common";
import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_SELECTED_PROFILE_NAME,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import type { StateRepository } from "../../../common/repositories/StateRepository";
import { LoadError } from "../../../error_notification/types/LoadError";

import { setSelectedProfileNameActionAtom } from "../actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
	mpdProfileStateAtom,
} from "./mpdProfileAtom";
import { mpdProfileStateRepositoryAtom } from "./mpdProfileStateRepositoryAtom";

const selectedProfileNameKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_SELECTED_PROFILE_NAME,
);

function createFakeDeviceSettingsRepository(
	initial: Record<string, unknown> = {},
): DeviceSettingsRepository {
	const backing = new Map<string, unknown>(Object.entries(initial));
	return {
		get: vi.fn((key: string, defaultValue?: unknown) =>
			backing.has(key) ? backing.get(key) : defaultValue,
		) as DeviceSettingsRepository["get"],
		set: vi.fn((key: string, value: unknown) => {
			backing.set(key, value);
		}) as DeviceSettingsRepository["set"],
		remove: vi.fn((key: string) => {
			backing.delete(key);
		}) as DeviceSettingsRepository["remove"],
		listKeys: vi.fn((prefix: string) =>
			[...backing.keys()].filter((key) => key.startsWith(prefix)),
		) as DeviceSettingsRepository["listKeys"],
	};
}

function buildProfile(name: string): MpdProfile {
	return create(MpdProfileSchema, { name, host: "localhost", port: 6600 });
}

async function flush() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Builds a store with mpdProfileStateAsyncAtom pre-resolved (bypassing the
 * repository fetch) and lets the async->sync unwrap settle, so
 * currentMpdProfileAtom can be read synchronously afterwards.
 */
async function createReadyStore(params: {
	state: MpdProfileState;
	selectedProfileName?: string;
}) {
	const store = createStore();
	store.set(
		deviceSettingsRepositoryAtom,
		createFakeDeviceSettingsRepository(
			params.selectedProfileName === undefined
				? {}
				: { [selectedProfileNameKey]: params.selectedProfileName },
		),
	);
	store.set(mpdProfileStateAsyncAtom, Promise.resolve(params.state));
	store.get(currentMpdProfileAtom); // primes the unwrap promise cache
	await flush();
	return store;
}

describe("currentMpdProfileAtom", () => {
	it("re-evaluates when selectedProfileNameAtom changes (reactivity regression)", async () => {
		const profileA = buildProfile("A");
		const profileB = buildProfile("B");
		const state = create(MpdProfileStateSchema, {
			currentProfile: profileA,
			profiles: [profileA, profileB],
		});
		const store = await createReadyStore({ state });

		expect(store.get(currentMpdProfileAtom)?.name).toBe("A");

		store.set(setSelectedProfileNameActionAtom, "B");

		expect(store.get(currentMpdProfileAtom)?.name).toBe("B");
	});

	it("uses the device-selected profile when it is present in the list", async () => {
		const profileA = buildProfile("A");
		const profileB = buildProfile("B");
		const state = create(MpdProfileStateSchema, {
			currentProfile: profileA,
			profiles: [profileA, profileB],
		});
		const store = await createReadyStore({ state, selectedProfileName: "B" });

		expect(store.get(currentMpdProfileAtom)?.name).toBe("B");
	});

	it("falls back to the server default when the device value is absent from the list", async () => {
		const profileA = buildProfile("A");
		const profileB = buildProfile("B");
		const state = create(MpdProfileStateSchema, {
			currentProfile: profileA,
			profiles: [profileA, profileB],
		});
		const store = await createReadyStore({
			state,
			selectedProfileName: "Deleted",
		});

		expect(store.get(currentMpdProfileAtom)?.name).toBe("A");
	});

	it("falls back to the first profile when the server default is itself absent from the list", async () => {
		const profileA = buildProfile("A");
		const profileB = buildProfile("B");
		const staleDefault = buildProfile("Stale");
		const state = create(MpdProfileStateSchema, {
			currentProfile: staleDefault,
			profiles: [profileA, profileB],
		});
		const store = await createReadyStore({ state });

		expect(store.get(currentMpdProfileAtom)?.name).toBe("A");
	});

	it("returns undefined when there are no profiles", async () => {
		const state = create(MpdProfileStateSchema, { profiles: [] });
		const store = await createReadyStore({ state });

		expect(store.get(currentMpdProfileAtom)).toBeUndefined();
	});
});

describe("mpdProfileStateAtom", () => {
	const raised: unknown[] = [];

	beforeEach(() => {
		raised.length = 0;
		vi.spyOn(Promise, "reject").mockImplementation((reason) => {
			raised.push(reason);
			return new Promise<never>(() => {});
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("wraps fetch failures in LoadError", async () => {
		const cause = new Error("transport failed");
		const store = createStore();
		store.set(mpdProfileStateRepositoryAtom, {
			fetch: async () => {
				throw cause;
			},
			save: () => Promise.resolve(),
		} satisfies StateRepository<MpdProfileState>);
		store.sub(mpdProfileStateAtom, () => {});

		await flush();

		expect(raised).toHaveLength(1);
		expect(raised[0]).toBeInstanceOf(LoadError);
		expect((raised[0] as LoadError).title).toBe("Could not load MPD profiles");
		expect((raised[0] as LoadError).cause).toBe(cause);
	});
});
