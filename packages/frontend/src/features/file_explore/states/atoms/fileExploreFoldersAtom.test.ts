import { create } from "@bufbuild/protobuf";
import { FolderSchema } from "@sola_mpd/shared/src/models/file_explore_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { createStore } from "jotai";
import { describe, expect, it } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../profile/states/atoms/mpdProfileAtom";
import { setSelectedFileExploreFolderActionAtom } from "../actions/setSelectedFileExploreFolderActionAtom";
import { selectedFileExploreFolderAtom } from "./fileExploreFoldersAtom";

function createFakeDeviceSettings(): DeviceSettingsRepository {
	const backing = new Map<string, unknown>();
	return {
		get: ((key: string, defaultValue?: unknown) =>
			backing.has(key)
				? backing.get(key)
				: defaultValue) as DeviceSettingsRepository["get"],
		set: ((key: string, value: unknown) => {
			backing.set(key, value);
		}) as DeviceSettingsRepository["set"],
		remove: ((key: string) => {
			backing.delete(key);
		}) as DeviceSettingsRepository["remove"],
		listKeys: () => [],
	};
}

async function createStoreWithProfiles() {
	const store = createStore();
	const profiles = ["A", "B"].map((name) =>
		create(MpdProfileSchema, { name, host: "localhost", port: 6600 }),
	);
	store.set(deviceSettingsRepositoryAtom, createFakeDeviceSettings());
	store.set(
		mpdProfileStateAsyncAtom,
		Promise.resolve(
			create(MpdProfileStateSchema, {
				currentProfile: profiles[0],
				profiles,
			}),
		),
	);
	store.get(currentMpdProfileAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));
	store.set(setSelectedProfileNameActionAtom, "A");
	return store;
}

describe("selectedFileExploreFolderAtom", () => {
	it("returns the selected folder under the active profile and undefined after switching profiles", async () => {
		const store = await createStoreWithProfiles();
		const folder = create(FolderSchema, { path: "Music/Rock" });

		store.set(setSelectedFileExploreFolderActionAtom, folder);
		expect(store.get(selectedFileExploreFolderAtom)).toEqual(folder);

		store.set(setSelectedProfileNameActionAtom, "B");
		expect(store.get(selectedFileExploreFolderAtom)).toBeUndefined();
	});
});
