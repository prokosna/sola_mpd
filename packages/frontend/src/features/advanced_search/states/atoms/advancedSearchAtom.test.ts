import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_ADVANCED_SEARCH_QUERY_LIMIT,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { DEFAULT_QUERY_LIMIT } from "../../functions/queryLimit";
import { setAdvancedSearchQueryLimitActionAtom } from "../actions/setAdvancedSearchQueryLimitActionAtom";
import { advancedSearchQueryLimitAtom } from "./advancedSearchAtom";

const queryLimitKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_ADVANCED_SEARCH_QUERY_LIMIT,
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

describe("advancedSearchQueryLimitAtom", () => {
	it("defaults to DEFAULT_QUERY_LIMIT when no value is stored", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(advancedSearchQueryLimitAtom)).toBe(DEFAULT_QUERY_LIMIT);
	});

	it("reads a valid limit from deviceSettingsRepositoryAtom", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [queryLimitKey]: 250 }),
		);

		expect(store.get(advancedSearchQueryLimitAtom)).toBe(250);
	});

	it("falls back to DEFAULT_QUERY_LIMIT when the stored value is invalid", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [queryLimitKey]: -5 }),
		);

		expect(store.get(advancedSearchQueryLimitAtom)).toBe(DEFAULT_QUERY_LIMIT);
	});

	it("persists updates via setAdvancedSearchQueryLimitActionAtom", () => {
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(setAdvancedSearchQueryLimitActionAtom, 50);

		expect(store.get(advancedSearchQueryLimitAtom)).toBe(50);
		expect(repository.set).toHaveBeenCalledWith(queryLimitKey, 50);
	});
});
