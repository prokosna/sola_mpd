import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_LOCALE,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { localeAtom } from "../atoms/localeAtom";
import { setLocaleActionAtom } from "./setLocaleActionAtom";

const localeKey = buildDeviceSettingKey(DEVICE_SETTING_KEY_LOCALE);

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

describe("setLocaleActionAtom", () => {
	it("persists the locale to deviceSettingsRepository and updates localeAtom", () => {
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(setLocaleActionAtom, "ja");

		expect(store.get(localeAtom)).toBe("ja");
		expect(repository.set).toHaveBeenCalledWith(localeKey, "ja");
	});
});
