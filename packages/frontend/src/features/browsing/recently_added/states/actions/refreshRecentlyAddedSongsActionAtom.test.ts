import { create } from "@bufbuild/protobuf";
import {
	type MpdProfile,
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore, type PrimitiveAtom } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../../common";
import type { MpdClient } from "../../../../mpd";
import { mpdCapabilitiesAtom } from "../../../../mpd/states/atoms/mpdCapabilitiesAtom";
import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../../profile/states/atoms/mpdProfileAtom";
import { selectedProfileNameAtom } from "../../../../profile/states/atoms/selectedProfileNameAtom";
import {
	initialRecentlyAddedFastState,
	recentlyAddedFastStateAtom,
} from "../atoms/recentlyAddedFastStateAtom";
import { loadMoreRecentlyAddedFastStateActionAtom } from "./loadMoreRecentlyAddedFastStateActionAtom";
import { refreshRecentlyAddedSongsActionAtom } from "./refreshRecentlyAddedSongsActionAtom";
import { setRecentlyAddedFastStateActionAtom } from "./setRecentlyAddedFastStateActionAtom";

type PendingFetch = {
	profile: MpdProfile;
	since: Date;
	offset: number;
	resolve: (songs: Song[]) => void;
	reject: (error: Error) => void;
};

const pendingFetches = vi.hoisted(() => [] as unknown[]) as PendingFetch[];
const slowRefreshes = vi.hoisted(() => [] as string[]);
const sinceDaysAgo = vi.hoisted(() => [] as number[]);

vi.mock("../../functions/recentlyAddedFastFetch", () => ({
	computeSinceTime: (daysAgo: number) => {
		sinceDaysAgo.push(daysAgo);
		return new Date(0);
	},
	fetchRecentlyAddedFastDelta: vi.fn(
		(_client: unknown, profile: MpdProfile, since: Date, offset: number) =>
			new Promise<Song[]>((resolve, reject) => {
				pendingFetches.push({ profile, since, offset, resolve, reject });
			}),
	),
}));

vi.mock("../../../../mpd/states/atoms/mpdCapabilitiesAtom", async () => {
	const { atom } = await import("jotai");
	return { mpdCapabilitiesAtom: atom({ isMpd024OrLater: true }) };
});

vi.mock("../atoms/recentlyAddedSongsAtom", async () => {
	const { atom } = await import("jotai");
	return {
		recentlyAddedSongsAsyncAtom: atom(null, () => {
			slowRefreshes.push("songs");
		}),
	};
});

vi.mock("../atoms/recentlyAddedFiltersAtom", async () => {
	const { atom } = await import("jotai");
	return {
		recentlyAddedFilterValuesMapAsyncAtom: atom(null, () => {
			slowRefreshes.push("filterValues");
		}),
	};
});

vi.mock(
	"../../../../all_songs/states/actions/refreshAllSongsActionAtom",
	async () => {
		const { atom } = await import("jotai");
		return {
			refreshAllSongsActionAtom: atom(null, () => {
				slowRefreshes.push("allSongs");
			}),
		};
	},
);

vi.mock("../../../../stats/states/atoms/statsAtom", async () => {
	const { atom } = await import("jotai");
	return { statsAtom: atom(undefined) };
});

function buildSongs(count: number, prefix: string): Song[] {
	return Array.from({ length: count }, (_, i) =>
		create(SongSchema, { path: `${prefix}${i}` }),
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

async function createStoreWithProfiles() {
	const store = createStore();
	const profiles = ["A", "B"].map((name) =>
		create(MpdProfileSchema, { name, host: "localhost", port: 6600 }),
	);
	store.set(deviceSettingsRepositoryAtom, createFakeDeviceSettings());
	store.set(mpdClientAtom, {} as MpdClient);
	store.set(
		mpdProfileStateAsyncAtom,
		Promise.resolve(
			create(MpdProfileStateSchema, {
				currentProfile: profiles[0],
				profiles,
			}),
		),
	);
	store.get(currentMpdProfileAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));
	store.set(selectedProfileNameAtom, "A");
	return store;
}

async function settle(
	run: Promise<void>,
	fetchIndex: number,
	songs: Song[],
): Promise<void> {
	pendingFetches[fetchIndex].resolve(songs);
	await run;
}

function paths(store: ReturnType<typeof createStore>): string[] {
	return store.get(recentlyAddedFastStateAtom).songs.map((s) => s.path);
}

function seedLoaded(store: ReturnType<typeof createStore>) {
	store.set(setRecentlyAddedFastStateActionAtom, "A", {
		...initialRecentlyAddedFastState,
		songs: buildSongs(2, "old"),
		daysVisible: 30,
		hasMore: true,
	});
}

describe("refreshRecentlyAddedSongsActionAtom (fast mode)", () => {
	beforeEach(() => {
		pendingFetches.length = 0;
		sinceDaysAgo.length = 0;
		slowRefreshes.length = 0;
	});

	it("re-fetches the loaded window from offset 0", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const run = store.set(refreshRecentlyAddedSongsActionAtom);
		await settle(run, 0, []);

		expect(sinceDaysAgo).toEqual([30]);
		expect(pendingFetches[0].offset).toBe(0);
		expect(slowRefreshes).toEqual([]);
	});

	it("re-queries from the stored cutoff instead of a recomputed one", async () => {
		const store = await createStoreWithProfiles();
		const since = new Date(2026, 0, 1);
		store.set(setRecentlyAddedFastStateActionAtom, "A", {
			...initialRecentlyAddedFastState,
			songs: buildSongs(2, "old"),
			daysVisible: 30,
			hasMore: false,
			since,
		});

		const run = store.set(refreshRecentlyAddedSongsActionAtom);
		await settle(run, 0, buildSongs(3, "new"));

		expect(sinceDaysAgo).toEqual([]);
		expect(pendingFetches[0].since).toBe(since);
		expect(store.get(recentlyAddedFastStateAtom)).toMatchObject({
			hasMore: false,
			since,
		});
	});

	it("clears its loading state when the profile switches mid-refresh", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const run = store.set(refreshRecentlyAddedSongsActionAtom);
		store.set(selectedProfileNameAtom, "B");
		await settle(run, 0, buildSongs(1, "stale"));
		store.set(selectedProfileNameAtom, "A");

		expect(store.get(recentlyAddedFastStateAtom)).toEqual(
			initialRecentlyAddedFastState,
		);
	});

	it("does not reject when a superseded refresh fails", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const first = store.set(refreshRecentlyAddedSongsActionAtom);
		const second = store.set(refreshRecentlyAddedSongsActionAtom);
		await settle(second, 1, buildSongs(1, "newer"));
		pendingFetches[0].reject(new Error("stale failure"));

		await expect(first).resolves.toBeUndefined();
		expect(paths(store)).toEqual(["newer0"]);
		expect(store.get(recentlyAddedFastStateAtom).error).toBeUndefined();
	});

	it("replaces songs with the full window and keeps daysVisible and hasMore", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const run = store.set(refreshRecentlyAddedSongsActionAtom);
		expect(store.get(recentlyAddedFastStateAtom).isLoading).toBe(true);
		await settle(run, 0, buildSongs(3, "new"));

		expect(paths(store)).toEqual(["new0", "new1", "new2"]);
		expect(store.get(recentlyAddedFastStateAtom)).toMatchObject({
			daysVisible: 30,
			hasMore: true,
			isLoading: false,
		});
		expect(store.get(recentlyAddedFastStateAtom).error).toBeUndefined();
	});

	it("does nothing when nothing is loaded and no load is in flight", async () => {
		const store = await createStoreWithProfiles();

		await store.set(refreshRecentlyAddedSongsActionAtom);

		expect(pendingFetches).toHaveLength(0);
		expect(store.get(recentlyAddedFastStateAtom)).toEqual(
			initialRecentlyAddedFastState,
		);
	});

	it("clears a failed initial load so it can be retried", async () => {
		const store = await createStoreWithProfiles();
		store.set(setRecentlyAddedFastStateActionAtom, "A", {
			...initialRecentlyAddedFastState,
			error: "offline",
		});

		await store.set(refreshRecentlyAddedSongsActionAtom);

		expect(pendingFetches).toHaveLength(0);
		expect(store.get(recentlyAddedFastStateAtom)).toEqual({
			...initialRecentlyAddedFastState,
			generation: 1,
		});
	});

	it("resets the state and discards the result when the initial load is in flight", async () => {
		const store = await createStoreWithProfiles();

		const load = store.set(loadMoreRecentlyAddedFastStateActionAtom);
		await store.set(refreshRecentlyAddedSongsActionAtom);
		expect(store.get(recentlyAddedFastStateAtom)).toMatchObject({
			songs: [],
			daysVisible: 0,
			isLoading: false,
		});

		await settle(load, 0, buildSongs(2, "stale"));
		expect(paths(store)).toEqual([]);
		expect(store.get(recentlyAddedFastStateAtom).isLoading).toBe(false);
	});

	it("does not let a loadMore started before the refresh overwrite the refreshed songs", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const load = store.set(loadMoreRecentlyAddedFastStateActionAtom);
		const refresh = store.set(refreshRecentlyAddedSongsActionAtom);
		await settle(refresh, 1, buildSongs(3, "new"));
		await settle(load, 0, buildSongs(1, "stale"));

		expect(paths(store)).toEqual(["new0", "new1", "new2"]);
		expect(store.get(recentlyAddedFastStateAtom)).toMatchObject({
			daysVisible: 30,
			isLoading: false,
		});
	});

	it("does not let an older refresh overwrite a newer one", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const first = store.set(refreshRecentlyAddedSongsActionAtom);
		const second = store.set(refreshRecentlyAddedSongsActionAtom);
		await settle(second, 1, buildSongs(2, "newer"));
		await settle(first, 0, buildSongs(1, "older"));

		expect(paths(store)).toEqual(["newer0", "newer1"]);
	});

	it("keeps songs and records the error when the fetch fails", async () => {
		const store = await createStoreWithProfiles();
		seedLoaded(store);

		const run = store.set(refreshRecentlyAddedSongsActionAtom);
		const failure = expect(run).rejects.toThrow("boom");
		pendingFetches[0].reject(new Error("boom"));
		await failure;

		expect(paths(store)).toEqual(["old0", "old1"]);
		expect(store.get(recentlyAddedFastStateAtom)).toMatchObject({
			isLoading: false,
			error: "boom",
			daysVisible: 30,
		});
	});
});

describe("refreshRecentlyAddedSongsActionAtom (slow mode)", () => {
	beforeEach(() => {
		pendingFetches.length = 0;
		slowRefreshes.length = 0;
	});

	it("refreshes the songs, the filter values and the all-songs source", async () => {
		const store = await createStoreWithProfiles();
		// The module mock above makes the capabilities atom writable.
		store.set(
			mpdCapabilitiesAtom as unknown as PrimitiveAtom<{
				isMpd024OrLater: boolean;
			}>,
			{ isMpd024OrLater: false },
		);

		await store.set(refreshRecentlyAddedSongsActionAtom);

		expect(slowRefreshes).toEqual(["songs", "filterValues", "allSongs"]);
		expect(pendingFetches).toHaveLength(0);
	});
});
