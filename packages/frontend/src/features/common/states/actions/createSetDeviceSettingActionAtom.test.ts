import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { buildDeviceSettingKey } from "../../const/deviceSettingKeys";
import type { DeviceSettingsRepository } from "../../repositories/DeviceSettingsRepository";
import { createDeviceSettingAtom } from "../atoms/deviceSettingAtom";
import { deviceSettingsRepositoryAtom } from "../atoms/deviceSettingsRepositoryAtom";
import { createSetDeviceSettingActionAtom } from "./createSetDeviceSettingActionAtom";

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

describe("createSetDeviceSettingActionAtom", () => {
	it("persists a value via deviceSettingsRepository.set and updates the atom", () => {
		const { atom: settingAtom, handle } = createDeviceSettingAtom<
			string | undefined
		>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : undefined),
		});
		const setActionAtom = createSetDeviceSettingActionAtom(handle);
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(setActionAtom, "next");

		expect(store.get(settingAtom)).toBe("next");
		expect(repository.set).toHaveBeenCalledWith(FULL_KEY, "next");
	});

	it("removes the key via deviceSettingsRepository.remove when given undefined", () => {
		const { atom: settingAtom, handle } = createDeviceSettingAtom<
			string | undefined
		>({
			deviceSettingKey: KEY,
			parse: (stored) => (typeof stored === "string" ? stored : undefined),
		});
		const setActionAtom = createSetDeviceSettingActionAtom(handle);
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository({
			[FULL_KEY]: "existing",
		});
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(setActionAtom, undefined);

		expect(store.get(settingAtom)).toBeUndefined();
		expect(repository.remove).toHaveBeenCalledWith(FULL_KEY);
	});
});
