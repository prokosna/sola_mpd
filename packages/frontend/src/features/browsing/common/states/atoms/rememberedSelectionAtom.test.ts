import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import type { DeviceSettingsRepository } from "../../../../common";
import {
	buildDeviceSettingKey,
	deviceSettingsRepositoryAtom,
} from "../../../../common";
import type { SelectionQueryParam } from "../../types/browserSelection";

import { createRememberedSelectionAtom } from "./rememberedSelectionAtom";

const DEVICE_SETTING_KEY = "browserSelection";
const key = buildDeviceSettingKey(DEVICE_SETTING_KEY);

function createFakeDeviceSettingsRepository(
	initial: Record<string, unknown> = {},
): DeviceSettingsRepository {
	const backing = new Map<string, unknown>(Object.entries(initial));
	return {
		get: vi.fn((k: string, defaultValue?: unknown) =>
			backing.has(k) ? backing.get(k) : defaultValue,
		) as DeviceSettingsRepository["get"],
		set: vi.fn((k: string, value: unknown) => {
			backing.set(k, value);
		}) as DeviceSettingsRepository["set"],
		remove: vi.fn((k: string) => {
			backing.delete(k);
		}) as DeviceSettingsRepository["remove"],
		listKeys: vi.fn((prefix: string) =>
			[...backing.keys()].filter((k) => k.startsWith(prefix)),
		) as DeviceSettingsRepository["listKeys"],
	};
}

describe("createRememberedSelectionAtom", () => {
	it("reads its initial value from the device settings repository", () => {
		const { atom: rememberedAtom } =
			createRememberedSelectionAtom(DEVICE_SETTING_KEY);
		const stored: SelectionQueryParam = { key: "bsel", value: "abc" };
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [key]: stored }),
		);

		expect(store.get(rememberedAtom)).toEqual(stored);
	});

	it("is undefined when the repository has no stored value", () => {
		const { atom: rememberedAtom } =
			createRememberedSelectionAtom(DEVICE_SETTING_KEY);
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(rememberedAtom)).toBe(undefined);
	});

	it("falls back to undefined when the stored value is malformed", () => {
		const { atom: rememberedAtom } =
			createRememberedSelectionAtom(DEVICE_SETTING_KEY);
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [key]: { key: 123 } }),
		);

		expect(store.get(rememberedAtom)).toBe(undefined);
	});
});
