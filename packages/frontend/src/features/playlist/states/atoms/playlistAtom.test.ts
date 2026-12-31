import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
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
import { setSelectedPlaylistActionAtom } from "../actions/setSelectedPlaylistActionAtom";
import { selectedPlaylistAtom } from "./playlistAtom";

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

describe("selectedPlaylistAtom", () => {
	it("returns the selected playlist under the active profile and undefined after switching profiles", async () => {
		const store = await createStoreWithProfiles();
		const playlist = create(PlaylistSchema, { name: "Favorites" });

		store.set(setSelectedPlaylistActionAtom, playlist);
		expect(store.get(selectedPlaylistAtom)).toEqual(playlist);

		store.set(setSelectedProfileNameActionAtom, "B");
		expect(store.get(selectedPlaylistAtom)).toBeUndefined();
	});
});
