import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../../common";
import type { SelectionQueryParam } from "../../types/browserSelection";
import { createRememberedSelectionAtom } from "../atoms/rememberedSelectionAtom";
import { createRememberSelectionActionAtom } from "./createRememberSelectionActionAtom";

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

describe("createRememberSelectionActionAtom", () => {
	it("persists a new selection to the device settings repository and updates the atom", () => {
		const { atom: rememberedSelectionAtom, handle } =
			createRememberedSelectionAtom(DEVICE_SETTING_KEY);
		const action = createRememberSelectionActionAtom(handle);
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		const value: SelectionQueryParam = { key: "bsel", value: "Rock" };
		store.set(action, value);

		expect(store.get(rememberedSelectionAtom)).toEqual(value);
		expect(repository.set).toHaveBeenCalledWith(key, value);
	});

	it("removes the stored value from the repository when cleared with undefined", () => {
		const { atom: rememberedSelectionAtom, handle } =
			createRememberedSelectionAtom(DEVICE_SETTING_KEY);
		const action = createRememberSelectionActionAtom(handle);
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository({
			[key]: { key: "bsel", value: "Rock" },
		});
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(action, undefined);

		expect(store.get(rememberedSelectionAtom)).toBeUndefined();
		expect(repository.remove).toHaveBeenCalledWith(key);
	});
});
