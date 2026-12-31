import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { buildDeviceSettingKey } from "../../const/deviceSettingKeys";
import type { DeviceSettingsRepository } from "../../repositories/DeviceSettingsRepository";
import { createDeviceSettingAtom } from "./deviceSettingAtom";
import { deviceSettingsRepositoryAtom } from "./deviceSettingsRepositoryAtom";

const KEY = "sampleSetting";
const FULL_KEY = buildDeviceSettingKey(KEY);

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

describe("createDeviceSettingAtom", () => {
	it("reads and parses the stored value from deviceSettingsRepositoryAtom", () => {
		const { atom: settingAtom } = createDeviceSettingAtom({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : "fallback"),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "custom" }),
		);

		expect(store.get(settingAtom)).toBe("custom");
	});

	it("returns the parsed fallback when the key is missing or invalid", () => {
		const { atom: settingAtom } = createDeviceSettingAtom({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "number" ? stored : 42),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "not-a-number" }),
		);

		expect(store.get(settingAtom)).toBe(42);
	});

	it("prefers the in-memory override atom once set, including undefined", () => {
		const { atom: settingAtom, handle } = createDeviceSettingAtom<
			string | undefined
		>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : undefined),
		});
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [FULL_KEY]: "stored" }),
		);

		expect(store.get(settingAtom)).toBe("stored");

		store.set(handle.overrideAtom, { value: "updated" });
		expect(store.get(settingAtom)).toBe("updated");

		store.set(handle.overrideAtom, { value: undefined });
		expect(store.get(settingAtom)).toBeUndefined();
	});
});
