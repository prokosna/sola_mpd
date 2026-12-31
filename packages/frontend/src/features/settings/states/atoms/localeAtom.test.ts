import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_LOCALE,
	type DeviceSettingsRepository,
	DeviceSettingsRepositoryLocalStorage,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { setLocaleActionAtom } from "../actions/setLocaleActionAtom";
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

	describe("cross-tab storage sync", () => {
		beforeEach(() => {
			globalThis.localStorage.clear();
		});

		it("live-updates a subscribed localeAtom on StorageEvent even after an in-tab update, and unsubscribes on unmount", () => {
			const addSpy = vi.spyOn(window, "addEventListener");
			const removeSpy = vi.spyOn(window, "removeEventListener");
			const store = createStore();
			store.set(
				deviceSettingsRepositoryAtom,
				new DeviceSettingsRepositoryLocalStorage(),
			);

			const onChange = vi.fn();
			const unsub = store.sub(localeAtom, onChange);

			expect(addSpy).toHaveBeenCalledWith("storage", expect.any(Function));
			expect(store.get(localeAtom)).toBe("en");

			// In-tab change sets the override atom and persists to localStorage.
			store.set(setLocaleActionAtom, "ja");
			expect(store.get(localeAtom)).toBe("ja");
			expect(onChange).toHaveBeenCalledTimes(1);

			// Another tab updates localStorage and triggers a storage event.
			globalThis.localStorage.setItem(localeKey, JSON.stringify("fr"));
			window.dispatchEvent(new StorageEvent("storage", { key: localeKey }));

			expect(store.get(localeAtom)).toBe("fr");
			expect(onChange).toHaveBeenCalledTimes(2);

			unsub();
			expect(removeSpy).toHaveBeenCalledWith("storage", expect.any(Function));

			// Subsequent storage events do not update or notify after unsubscribe.
			globalThis.localStorage.setItem(localeKey, JSON.stringify("de"));
			window.dispatchEvent(new StorageEvent("storage", { key: localeKey }));
			expect(onChange).toHaveBeenCalledTimes(2);

			addSpy.mockRestore();
			removeSpy.mockRestore();
		});
	});
});
