import { AdvancedSearchCommand_SimilarityType } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_SIMILARITY_SEARCH_TYPE,
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { setSimilaritySearchTypeActionAtom } from "../actions/setSimilaritySearchTypeActionAtom";
import { similaritySearchTypeAtom } from "./similaritySearchAtom";

const similarityTypeKey = buildDeviceSettingKey(
	DEVICE_SETTING_KEY_SIMILARITY_SEARCH_TYPE,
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

describe("similaritySearchTypeAtom", () => {
	it("defaults to MUQ when no value is stored", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository(),
		);

		expect(store.get(similaritySearchTypeAtom)).toBe(
			AdvancedSearchCommand_SimilarityType.MUQ,
		);
	});

	it("reads a stored type from deviceSettingsRepositoryAtom", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({
				[similarityTypeKey]: AdvancedSearchCommand_SimilarityType.MERT,
			}),
		);

		expect(store.get(similaritySearchTypeAtom)).toBe(
			AdvancedSearchCommand_SimilarityType.MERT,
		);
	});

	it("falls back to MUQ when the stored value is invalid", () => {
		const store = createStore();
		store.set(
			deviceSettingsRepositoryAtom,
			createFakeDeviceSettingsRepository({ [similarityTypeKey]: 999 }),
		);

		expect(store.get(similaritySearchTypeAtom)).toBe(
			AdvancedSearchCommand_SimilarityType.MUQ,
		);
	});

	it("persists updates via setSimilaritySearchTypeActionAtom", () => {
		const store = createStore();
		const repository = createFakeDeviceSettingsRepository();
		store.set(deviceSettingsRepositoryAtom, repository);

		store.set(
			setSimilaritySearchTypeActionAtom,
			AdvancedSearchCommand_SimilarityType.ACOUSTIC_FEATURES,
		);

		expect(store.get(similaritySearchTypeAtom)).toBe(
			AdvancedSearchCommand_SimilarityType.ACOUSTIC_FEATURES,
		);
		expect(repository.set).toHaveBeenCalledWith(
			similarityTypeKey,
			AdvancedSearchCommand_SimilarityType.ACOUSTIC_FEATURES,
		);
	});
});
