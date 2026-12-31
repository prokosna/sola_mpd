import { AdvancedSearchCommand_TextToMusicType } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_TEXT_TO_MUSIC_TYPE,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { setTextToMusicTypeActionAtom } from "../actions/setTextToMusicTypeActionAtom";
import { textToMusicTypeAtom } from "./textToMusicSearchAtom";

const textToMusicTypeKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_TEXT_TO_MUSIC_TYPE,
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

describe("textToMusicTypeAtom", () => {
	it("defaults to MUQ_MULAN when no value is stored", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(textToMusicTypeAtom)).toBe(
			AdvancedSearchCommand_TextToMusicType.MUQ_MULAN,
		);
	});

	it("reads a stored type from deviceSettingsRepositoryAtom", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({
				[textToMusicTypeKey]: AdvancedSearchCommand_TextToMusicType.CLAP,
			}),
		);

		expect(store.get(textToMusicTypeAtom)).toBe(
			AdvancedSearchCommand_TextToMusicType.CLAP,
		);
	});

	it("falls back to MUQ_MULAN when the stored value is invalid", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [textToMusicTypeKey]: "invalid" }),
		);

		expect(store.get(textToMusicTypeAtom)).toBe(
			AdvancedSearchCommand_TextToMusicType.MUQ_MULAN,
		);
	});

	it("persists updates via setTextToMusicTypeActionAtom", () => {
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(
			setTextToMusicTypeActionAtom,
			AdvancedSearchCommand_TextToMusicType.CLAP,
		);

		expect(store.get(textToMusicTypeAtom)).toBe(
			AdvancedSearchCommand_TextToMusicType.CLAP,
		);
		expect(repository.set).toHaveBeenCalledWith(
			textToMusicTypeKey,
			AdvancedSearchCommand_TextToMusicType.CLAP,
		);
	});
});
