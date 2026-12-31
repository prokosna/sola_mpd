import { create } from "@bufbuild/protobuf";
import {
	MpdCommand_Status_StatsResponseSchema,
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { MpdStatsSchema } from "@sola_mpd/shared/src/models/mpd/mpd_stats_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../profile/states/atoms/mpdProfileAtom";
import { statsAtom } from "../../../stats/states/atoms/statsAtom";
import { refreshAllSongsActionAtom } from "../actions/refreshAllSongsActionAtom";
import { setIsAllSongsLoadingActionAtom } from "../actions/setIsAllSongsLoadingActionAtom";
import {
	isAllSongsLoadingAtom,
	syncAllSongsLoadingEffectAtom,
} from "./allSongsUiAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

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

function statsResponse(version: string) {
	return create(MpdResponseSchema, {
		command: {
			case: "stats",
			value: create(MpdCommand_Status_StatsResponseSchema, {
				stats: create(MpdStatsSchema, { version }),
			}),
		},
	});
}

function listAllSongsResponse(paths: string[] = []) {
	return create(MpdResponseSchema, {
		command: {
			case: "listAllSongs",
			value: {
				songs: paths.map((path) => create(SongSchema, { path })),
			},
		},
	});
}

async function createAllSongsStore(commandImpl: MpdClient["command"]) {
	const store = createStore();
	const profiles = ["A", "B"].map((name) =>
		create(MpdProfileSchema, { name, host: "localhost", port: 6600 }),
	);
	store.set(deviceSettingsRepositoryAtom, createFakeDeviceSettings());
	store.set(mpdClientAtom, {
		command: commandImpl,
		commandBulk: vi.fn(async () => {}),
	});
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
	await flush();
	store.set(setSelectedProfileNameActionAtom, "A");
	store.get(statsAtom);
	await flush();
	return store;
}

describe("syncAllSongsLoadingEffectAtom", () => {
	it("never subscribes to allSongsAsyncAtom on MPD 0.24+", async () => {
		const command = vi.fn(async (req) => {
			if (req.command.case === "stats") {
				return statsResponse("0.24.0");
			}
			throw new Error(`Unexpected command: ${req.command.case}`);
		});
		const store = await createAllSongsStore(command);

		const unsubscribe = store.sub(syncAllSongsLoadingEffectAtom, () => {});
		await flush();

		expect(
			command.mock.calls.some(([req]) => req.command.case === "listAllSongs"),
		).toBe(false);

		unsubscribe();
	});

	it("keeps isAllSongsLoadingAtom false during a slow-mode background refresh that succeeds", async () => {
		let resolveRefresh: (value: MpdResponse) => void = () => {};
		let listCount = 0;
		const store = await createAllSongsStore(
			vi.fn((req) => {
				if (req.command.case === "stats") {
					return Promise.resolve(statsResponse("0.23.15"));
				}
				listCount += 1;
				if (listCount === 1) {
					return Promise.resolve(listAllSongsResponse(["/a.flac"]));
				}
				return new Promise<MpdResponse>((resolve) => {
					resolveRefresh = resolve;
				});
			}),
		);

		const unsubscribe = store.sub(syncAllSongsLoadingEffectAtom, () => {});
		await flush();
		expect(store.get(isAllSongsLoadingAtom)).toBe(true);

		store.set(setIsAllSongsLoadingActionAtom, false);
		expect(store.get(isAllSongsLoadingAtom)).toBe(false);

		store.set(refreshAllSongsActionAtom);
		expect(store.get(isAllSongsLoadingAtom)).toBe(false);

		resolveRefresh(listAllSongsResponse(["/a.flac", "/b.flac"]));
		await flush();
		expect(store.get(isAllSongsLoadingAtom)).toBe(false);

		unsubscribe();
	});

	it("raises isAllSongsLoadingAtom to true when currentMpdProfileAtom changes", async () => {
		const store = await createAllSongsStore(
			vi.fn(async (req) =>
				req.command.case === "stats"
					? statsResponse("0.23.15")
					: listAllSongsResponse(),
			),
		);

		const unsubscribe = store.sub(syncAllSongsLoadingEffectAtom, () => {});
		await flush();
		store.set(setIsAllSongsLoadingActionAtom, false);
		expect(store.get(isAllSongsLoadingAtom)).toBe(false);

		store.set(setSelectedProfileNameActionAtom, "B");
		expect(store.get(isAllSongsLoadingAtom)).toBe(true);

		await flush();
		unsubscribe();
	});

	it("clears isAllSongsLoadingAtom from true to false when a slow-mode fetch rejects", async () => {
		let rejectList: (reason?: unknown) => void = () => {};
		const store = await createAllSongsStore(
			vi.fn((req) => {
				if (req.command.case === "stats") {
					return Promise.resolve(statsResponse("0.23.15"));
				}
				return new Promise<never>((_resolve, reject) => {
					rejectList = reject;
				});
			}),
		);

		const unsubscribe = store.sub(syncAllSongsLoadingEffectAtom, () => {});
		expect(store.get(isAllSongsLoadingAtom)).toBe(true);

		rejectList(new Error("MPD connection error"));
		await flush();

		expect(store.get(isAllSongsLoadingAtom)).toBe(false);

		unsubscribe();
	});
});
