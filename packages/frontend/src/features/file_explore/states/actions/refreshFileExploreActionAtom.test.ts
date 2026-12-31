import { create } from "@bufbuild/protobuf";
import {
	type Folder,
	FolderSchema,
} from "@sola_mpd/shared/src/models/file_explore_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../profile/states/atoms/mpdProfileAtom";
import {
	fileExploreFoldersAsyncAtom,
	selectedFileExploreFolderAtom,
} from "../atoms/fileExploreFoldersAtom";
import { fileExploreSongsAsyncAtom } from "../atoms/fileExploreSongsAtom";
import { refreshFileExploreActionAtom } from "./refreshFileExploreActionAtom";
import { setSelectedFileExploreFolderActionAtom } from "./setSelectedFileExploreFolderActionAtom";

const pendingFolders = vi.hoisted(() => [] as unknown[]) as {
	resolve: (folders: Folder[]) => void;
	reject: (error: Error) => void;
}[];
const fetchedSongsFor = vi.hoisted(() => [] as string[]);

vi.mock("../../application/fetchFileExploreFolders", () => ({
	fetchFileExploreFolders: vi.fn(
		() =>
			new Promise((resolve, reject) => {
				pendingFolders.push({ resolve, reject });
			}),
	),
}));

vi.mock("../../application/fetchFileExploreSongs", () => ({
	fetchFileExploreSongs: vi.fn(
		async (_client: unknown, _profile: unknown, folder: Folder) => {
			fetchedSongsFor.push(folder.path);
			return [];
		},
	),
}));

function folder(path: string) {
	return create(FolderSchema, { path });
}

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
	store.set(mpdClientAtom, {} as MpdClient);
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

async function loadSelected(store: ReturnType<typeof createStore>) {
	store.set(setSelectedFileExploreFolderActionAtom, folder("Music/Rock"));
	const initial = store.get(fileExploreFoldersAsyncAtom);
	pendingFolders[0].resolve([folder("Music"), folder("Music/Rock")]);
	await initial;
	await store.get(fileExploreSongsAsyncAtom);
	pendingFolders.length = 0;
	fetchedSongsFor.length = 0;
}

describe("refreshFileExploreActionAtom", () => {
	beforeEach(() => {
		pendingFolders.length = 0;
		fetchedSongsFor.length = 0;
	});

	it("does not fetch the folder list without a selection", async () => {
		const store = await createStoreWithProfiles();

		await store.set(refreshFileExploreActionAtom);

		expect(pendingFolders).toEqual([]);
		expect(fetchedSongsFor).toEqual([]);
	});

	it("clears the selection when the folder no longer exists", async () => {
		const store = await createStoreWithProfiles();
		await loadSelected(store);

		const run = store.set(refreshFileExploreActionAtom);
		pendingFolders[0].resolve([folder("Music")]);
		await run;

		expect(store.get(selectedFileExploreFolderAtom)).toBeUndefined();
		expect(fetchedSongsFor).toEqual([]);
	});

	it("refreshes the songs of a folder that still exists", async () => {
		const store = await createStoreWithProfiles();
		await loadSelected(store);

		const run = store.set(refreshFileExploreActionAtom);
		pendingFolders[0].resolve([folder("Music"), folder("Music/Rock")]);
		await run;
		await store.get(fileExploreSongsAsyncAtom);

		expect(store.get(selectedFileExploreFolderAtom)?.path).toBe("Music/Rock");
		expect(fetchedSongsFor).toEqual(["Music/Rock"]);
	});

	it("does not write after a profile switch during the folder fetch", async () => {
		const store = await createStoreWithProfiles();
		await loadSelected(store);

		const run = store.set(refreshFileExploreActionAtom);
		store.set(setSelectedProfileNameActionAtom, "B");
		pendingFolders[0].resolve([folder("Music")]);
		await run;

		expect(store.get(selectedFileExploreFolderAtom)).toBeUndefined();
		store.set(setSelectedProfileNameActionAtom, "A");
		expect(store.get(selectedFileExploreFolderAtom)?.path).toBe("Music/Rock");
		expect(fetchedSongsFor).toEqual([]);
	});

	it("ignores an older refresh that finishes after a newer one", async () => {
		const store = await createStoreWithProfiles();
		await loadSelected(store);

		const older = store.set(refreshFileExploreActionAtom);
		const newer = store.set(refreshFileExploreActionAtom);
		pendingFolders[1].resolve([folder("Music"), folder("Music/Rock")]);
		await newer;
		pendingFolders[0].resolve([folder("Music")]);
		await older;

		expect(store.get(selectedFileExploreFolderAtom)?.path).toBe("Music/Rock");
	});

	it("leaves a failed folder load to the folder tree to report", async () => {
		const store = await createStoreWithProfiles();
		await loadSelected(store);

		const run = store.set(refreshFileExploreActionAtom);
		pendingFolders[0].reject(new Error("boom"));

		await expect(run).resolves.toBeUndefined();
		expect(store.get(selectedFileExploreFolderAtom)?.path).toBe("Music/Rock");
		expect(fetchedSongsFor).toEqual([]);
	});
});
