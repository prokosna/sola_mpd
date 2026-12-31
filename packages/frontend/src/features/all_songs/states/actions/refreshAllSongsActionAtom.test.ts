import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore, type PrimitiveAtom } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdCapabilitiesAtom } from "../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../profile/states/atoms/mpdProfileAtom";
import {
	allSongsFastLoadGenerationAtom,
	allSongsFastStateAtom,
	initialAllSongsFastState,
} from "../atoms/allSongsFastStateAtom";
import { refreshAllSongsActionAtom } from "./refreshAllSongsActionAtom";
import { setAllSongsFastStateActionAtom } from "./setAllSongsFastStateActionAtom";

const slowRefreshes = vi.hoisted(() => [] as string[]);

vi.mock("../../../mpd/states/atoms/mpdCapabilitiesAtom", async () => {
	const { atom } = await import("jotai");
	return { mpdCapabilitiesAtom: atom({ isMpd024OrLater: true }) };
});

vi.mock("../atoms/allSongsAtom", async () => {
	const { atom } = await import("jotai");
	return {
		allSongsAsyncAtom: atom(null, () => {
			slowRefreshes.push("allSongs");
		}),
	};
});

function buildSongs(count: number): Song[] {
	return Array.from({ length: count }, (_, i) =>
		create(SongSchema, { path: `s${i}` }),
	);
}

function createFakeDeviceSettings(): DeviceSettingsRepository {
	const backing = new Map<string, unknown>();
	return {
		get: ((key: string, defaultValue?: unknown) =>
			backing.has(key)
				? backing.get(key)
				: defaultValue) as DeviceSettingsRepository["get"],
		set: ((key: string, value: unknown) => {
			backing.set(key, value);
		}) as DeviceSettingsRepository["set"],
		remove: ((key: string) => {
			backing.delete(key);
		}) as DeviceSettingsRepository["remove"],
		listKeys: () => [],
	};
}

async function createStoreWithProfile() {
	const store = createStore();
	const profile = create(MpdProfileSchema, {
		name: "A",
		host: "localhost",
		port: 6600,
	});
	store.set(deviceSettingsRepositoryAtom, createFakeDeviceSettings());
	store.set(mpdClientAtom, {} as MpdClient);
	store.set(
		mpdProfileStateAsyncAtom,
		Promise.resolve(
			create(MpdProfileStateSchema, {
				currentProfile: profile,
				profiles: [profile],
			}),
		),
	);
	store.get(currentMpdProfileAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));
	store.set(setSelectedProfileNameActionAtom, "A");
	return store;
}

describe("refreshAllSongsActionAtom", () => {
	beforeEach(() => {
		slowRefreshes.length = 0;
	});

	it("does nothing when nothing was loaded", async () => {
		const store = await createStoreWithProfile();

		store.set(refreshAllSongsActionAtom);

		expect(store.get(allSongsFastLoadGenerationAtom)).toBe(0);
	});

	it("resets a loaded state and bumps the generation", async () => {
		const store = await createStoreWithProfile();
		store.set(setAllSongsFastStateActionAtom, "A", {
			...initialAllSongsFastState,
			songs: buildSongs(3),
			offset: 3,
			hasMore: false,
		});

		store.set(refreshAllSongsActionAtom);

		expect(store.get(allSongsFastStateAtom)).toEqual(initialAllSongsFastState);
		expect(store.get(allSongsFastLoadGenerationAtom)).toBe(1);
	});

	it("resets a fully loaded empty library so songs added later show up", async () => {
		const store = await createStoreWithProfile();
		store.set(setAllSongsFastStateActionAtom, "A", {
			...initialAllSongsFastState,
			hasMore: false,
		});

		store.set(refreshAllSongsActionAtom);

		expect(store.get(allSongsFastStateAtom)).toEqual(initialAllSongsFastState);
	});

	it("resets a failed initial load so the page retries", async () => {
		const store = await createStoreWithProfile();
		store.set(setAllSongsFastStateActionAtom, "A", {
			...initialAllSongsFastState,
			error: "boom",
		});

		store.set(refreshAllSongsActionAtom);

		expect(store.get(allSongsFastStateAtom)).toEqual(initialAllSongsFastState);
	});

	it("resets a first load that is still in flight", async () => {
		const store = await createStoreWithProfile();
		store.set(setAllSongsFastStateActionAtom, "A", {
			...initialAllSongsFastState,
			isLoading: true,
		});

		store.set(refreshAllSongsActionAtom);

		expect(store.get(allSongsFastStateAtom).isLoading).toBe(false);
		expect(store.get(allSongsFastLoadGenerationAtom)).toBe(1);
	});

	it("refreshes the async atom in slow mode and leaves the fast state alone", async () => {
		const store = await createStoreWithProfile();
		store.set(
			mpdCapabilitiesAtom as unknown as PrimitiveAtom<{
				isMpd024OrLater: boolean;
			}>,
			{ isMpd024OrLater: false },
		);
		store.set(setAllSongsFastStateActionAtom, "A", {
			...initialAllSongsFastState,
			songs: buildSongs(1),
		});

		store.set(refreshAllSongsActionAtom);

		expect(slowRefreshes).toEqual(["allSongs"]);
		expect(store.get(allSongsFastStateAtom).songs).toHaveLength(1);
	});
});
