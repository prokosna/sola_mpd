import { create } from "@bufbuild/protobuf";
import {
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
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
import { refreshPlayQueueSongsActionAtom } from "../actions/refreshPlayQueueSongsActionAtom";
import { setIsPlayQueueLoadingActionAtom } from "../actions/setIsPlayQueueLoadingActionAtom";
import {
	isPlayQueueLoadingAtom,
	syncPlayQueueLoadingEffectAtom,
} from "./playQueueUiAtom";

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

function playlistInfoResponse(paths: string[] = []) {
	return create(MpdResponseSchema, {
		command: {
			case: "playlistinfo",
			value: {
				songs: paths.map((path) => create(SongSchema, { path })),
			},
		},
	});
}

async function createPlayQueueStore(commandImpl: MpdClient["command"]) {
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
	return store;
}

describe("syncPlayQueueLoadingEffectAtom", () => {
	it("keeps isPlayQueueLoadingAtom false during a background refresh that succeeds", async () => {
		let resolveRefresh: (value: MpdResponse) => void = () => {};
		let callCount = 0;
		const store = await createPlayQueueStore(
			vi.fn(() => {
				callCount += 1;
				if (callCount === 1) {
					return Promise.resolve(playlistInfoResponse(["/a.flac"]));
				}
				return new Promise<MpdResponse>((resolve) => {
					resolveRefresh = resolve;
				});
			}),
		);

		const unsubscribe = store.sub(syncPlayQueueLoadingEffectAtom, () => {});
		await flush();
		expect(store.get(isPlayQueueLoadingAtom)).toBe(true);

		store.set(setIsPlayQueueLoadingActionAtom, false);
		expect(store.get(isPlayQueueLoadingAtom)).toBe(false);

		store.set(refreshPlayQueueSongsActionAtom);
		expect(store.get(isPlayQueueLoadingAtom)).toBe(false);

		resolveRefresh(playlistInfoResponse(["/a.flac", "/b.flac"]));
		await flush();
		expect(store.get(isPlayQueueLoadingAtom)).toBe(false);

		unsubscribe();
	});

	it("raises isPlayQueueLoadingAtom to true when currentMpdProfileAtom changes", async () => {
		const store = await createPlayQueueStore(
			vi.fn(async () => playlistInfoResponse()),
		);

		const unsubscribe = store.sub(syncPlayQueueLoadingEffectAtom, () => {});
		await flush();
		store.set(setIsPlayQueueLoadingActionAtom, false);
		expect(store.get(isPlayQueueLoadingAtom)).toBe(false);

		store.set(setSelectedProfileNameActionAtom, "B");
		expect(store.get(isPlayQueueLoadingAtom)).toBe(true);

		await flush();
		unsubscribe();
	});

	it("clears isPlayQueueLoadingAtom from true to false when a fetch rejects", async () => {
		let rejectFetch: (reason?: unknown) => void = () => {};
		const store = await createPlayQueueStore(
			vi.fn(
				() =>
					new Promise<never>((_resolve, reject) => {
						rejectFetch = reject;
					}),
			),
		);

		const unsubscribe = store.sub(syncPlayQueueLoadingEffectAtom, () => {});
		expect(store.get(isPlayQueueLoadingAtom)).toBe(true);

		rejectFetch(new Error("MPD connection error"));
		await flush();

		expect(store.get(isPlayQueueLoadingAtom)).toBe(false);

		unsubscribe();
	});
});
