import { create } from "@bufbuild/protobuf";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { SongTableStateSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";
import type { DeviceSettingsRepository } from "../../../common";
import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_SONG_TABLE_LAYOUT,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import type { SongTableStateRepository } from "../../repositories/SongTableStateRepository";
import type { SongTableDeviceLayout } from "../../types/songTableTypes";
import { songTableDeviceLayoutAtom } from "../atoms/songTableDeviceLayoutAtom";
import { songTableStateRepositoryAtom } from "../atoms/songTableStateRepositoryAtom";
import { setSongTableDeviceLayoutActionAtom } from "./setSongTableDeviceLayoutActionAtom";

const layoutKey = buildDeviceSettingKey(DEVICE_SETTING_KEY_SONG_TABLE_LAYOUT);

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

function createFakeSongTableStateRepository(
	fetch: SongTableStateRepository["fetch"],
): SongTableStateRepository {
	return {
		fetch: vi.fn(fetch),
		save: vi.fn(async () => {}),
	};
}

async function flush() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("setSongTableDeviceLayoutActionAtom", () => {
	it("refuses to write while the migration is still pending", () => {
		const store = createStore();
		const deviceRepository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, deviceRepository);
		store.set(
			songTableStateRepositoryAtom,
			createFakeSongTableStateRepository(() => new Promise(() => {})),
		);

		store.get(songTableDeviceLayoutAtom); // primes; migration never settles

		store.set(setSongTableDeviceLayoutActionAtom, {
			widthFlexByTag: { [Song_MetadataTag.ARTIST]: 999 },
			sort: [],
		});

		expect(store.get(songTableDeviceLayoutAtom)).toBeUndefined();
		expect(deviceRepository.set).not.toHaveBeenCalledWith(
			layoutKey,
			expect.anything(),
		);
	});

	it("persists a new value to the device settings repository once ready", async () => {
		const store = createStore();
		const deviceRepository = createFakeDeviceSettingsRepository({
			[layoutKey]: { widthFlexByTag: {}, sort: [] },
		});
		store.set(deviceSettingsRepositoryAtom, deviceRepository);
		store.set(
			songTableStateRepositoryAtom,
			createFakeSongTableStateRepository(async () =>
				create(SongTableStateSchema, {}),
			),
		);
		store.get(songTableDeviceLayoutAtom);
		await flush();

		const newLayout: SongTableDeviceLayout = {
			widthFlexByTag: { [Song_MetadataTag.ARTIST]: 120 },
			sort: [],
		};
		store.set(setSongTableDeviceLayoutActionAtom, newLayout);

		expect(store.get(songTableDeviceLayoutAtom)).toEqual(newLayout);
		expect(deviceRepository.set).toHaveBeenCalledWith(layoutKey, newLayout);
	});
});
