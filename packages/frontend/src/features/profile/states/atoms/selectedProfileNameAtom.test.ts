import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DeviceSettingsRepository } from "../../../common";
import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_SELECTED_PROFILE_NAME,
	DeviceSettingsRepositoryLocalStorage,
	deviceSettingsRepositoryAtom,
} from "../../../common";

import { selectedProfileNameAtom } from "./selectedProfileNameAtom";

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

describe("selectedProfileNameAtom", () => {
	it("reads its initial value from the device settings repository", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [selectedProfileNameKey]: "Home" }),
		);

		expect(store.get(selectedProfileNameAtom)).toBe("Home");
	});

	it("is undefined when the repository has no stored value", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(selectedProfileNameAtom)).toBeUndefined();
	});

	it("falls back to undefined when the stored value is not a string", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [selectedProfileNameKey]: 123 }),
		);

		expect(store.get(selectedProfileNameAtom)).toBeUndefined();
	});

	describe("cross-tab isolation", () => {
		beforeEach(() => {
			globalThis.localStorage.clear();
		});

		it("does not switch a mounted tab's selected profile on external storage events", () => {
			globalThis.localStorage.setItem(
				selectedProfileNameKey,
				JSON.stringify("ProfileA"),
			);
			const store = createStore();
			store.set(
				deviceSettingsRepositoryAtom,
				new DeviceSettingsRepositoryLocalStorage(),
			);

			const onChange = vi.fn();
			const unsub = store.sub(selectedProfileNameAtom, onChange);

			expect(store.get(selectedProfileNameAtom)).toBe("ProfileA");

			globalThis.localStorage.setItem(
				selectedProfileNameKey,
				JSON.stringify("ProfileB"),
			);
			window.dispatchEvent(
				new StorageEvent("storage", { key: selectedProfileNameKey }),
			);

			expect(store.get(selectedProfileNameAtom)).toBe("ProfileA");
			expect(onChange).not.toHaveBeenCalled();

			unsub();
		});
	});
});
