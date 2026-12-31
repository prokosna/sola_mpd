import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_LOCALE,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { localeAtom, localeCollatorAtom } from "./localeAtom";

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

describe("localeAtom", () => {
	it("defaults to 'en' when no locale is stored", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(localeAtom)).toBe("en");
	});

	it("reads the stored locale from deviceSettingsRepositoryAtom", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [localeKey]: "ja" }),
		);

		expect(store.get(localeAtom)).toBe("ja");
		expect(store.get(localeCollatorAtom).resolvedOptions().locale).toMatch(
			/^ja/,
		);
	});

	it("falls back to 'en' when the stored value is invalid or empty", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [localeKey]: "" }),
		);

		expect(store.get(localeAtom)).toBe("en");
	});
});
