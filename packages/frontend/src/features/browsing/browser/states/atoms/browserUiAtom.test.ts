import { create } from "@bufbuild/protobuf";
import { BrowserStateSchema } from "@sola_mpd/shared/src/models/browser_pb.js";
import {
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	Song_MetadataTag,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../../common";
import { searchParamsAtom } from "../../../../location/states/atoms/locationAtom";
import type { MpdClient } from "../../../../mpd";
import { mpdClientAtom } from "../../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../../profile/states/actions/setSelectedProfileNameActionAtom";
import {
	currentMpdProfileAtom,
	mpdProfileStateAsyncAtom,
} from "../../../../profile/states/atoms/mpdProfileAtom";
import { BROWSER_SELECTION_QUERY_PARAM } from "../../../common/const/browsingSelectionQueryParams";
import { encodeBrowserSelection } from "../../../common/functions/serializeBrowserSelection";
import { refreshBrowserLibraryActionAtom } from "../actions/refreshBrowserLibraryActionAtom";
import { setIsBrowserLoadingActionAtom } from "../actions/setIsBrowserLoadingActionAtom";
import { browserFiltersAtom } from "./browserFiltersAtom";
import { browserStateAsyncAtom } from "./browserStateAtom";
import {
	isBrowserLoadingAtom,
	syncBrowserLoadingEffectAtom,
} from "./browserUiAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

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

function encodeArtistSelection(artist: string): string {
	const params = new URLSearchParams();
	params.set(
		BROWSER_SELECTION_QUERY_PARAM,
		encodeBrowserSelection([
			{ tag: Song_MetadataTag.ARTIST, values: [artist] },
		]),
	);
	return `?${params.toString()}`;
}

function searchResponse(paths: string[] = []) {
	return create(MpdResponseSchema, {
		command: {
			case: "search",
			value: {
				songs: paths.map((path) => create(SongSchema, { path })),
			},
		},
	});
}

function listResponse(values: string[] = []) {
	return create(MpdResponseSchema, {
		command: {
			case: "list",
			value: { values },
		},
	});
}

async function createBrowserStore(commandImpl: MpdClient["command"]) {
	const store = createStore();
	const profile = create(MpdProfileSchema, {
		name: "A",
		host: "localhost",
		port: 6600,
	});
	store.set(deviceSettingsRepositoryAtom, createFakeDeviceSettings());
	store.set(mpdClientAtom, {
		command: commandImpl,
		commandBulk: vi.fn(async () => {}),
	});
	store.set(
		mpdProfileStateAsyncAtom,
		Promise.resolve(
			create(MpdProfileStateSchema, {
				currentProfile: profile,
				profiles: [profile],
			}),
		),
	);
	store.get(currentMpdProfileAtom);
	store.set(
		browserStateAsyncAtom,
		Promise.resolve(
			create(BrowserStateSchema, {
				filterTags: [Song_MetadataTag.ARTIST],
			}),
		),
	);
	store.set(searchParamsAtom, encodeArtistSelection("Beatles"));
	store.get(browserFiltersAtom);
	await flush();
	store.set(setSelectedProfileNameActionAtom, "A");
	return store;
}

describe("syncBrowserLoadingEffectAtom", () => {
	it("keeps isBrowserLoadingAtom false during a background refresh that succeeds", async () => {
		let resolveRefresh: (value: MpdResponse) => void = () => {};
		let searchCount = 0;
		const store = await createBrowserStore(
			vi.fn((req) => {
				if (req.command.case === "list") {
					return Promise.resolve(listResponse(["Beatles"]));
				}
				searchCount += 1;
				if (searchCount === 1) {
					return Promise.resolve(searchResponse(["/a.flac"]));
				}
				return new Promise<MpdResponse>((resolve) => {
					resolveRefresh = resolve;
				});
			}),
		);

		const unsubscribe = store.sub(syncBrowserLoadingEffectAtom, () => {});
		await flush();
		expect(store.get(isBrowserLoadingAtom)).toBe(true);

		store.set(setIsBrowserLoadingActionAtom, false);
		expect(store.get(isBrowserLoadingAtom)).toBe(false);

		store.set(refreshBrowserLibraryActionAtom);
		expect(store.get(isBrowserLoadingAtom)).toBe(false);

		resolveRefresh(searchResponse(["/a.flac", "/b.flac"]));
		await flush();
		expect(store.get(isBrowserLoadingAtom)).toBe(false);

		unsubscribe();
	});

	it("raises isBrowserLoadingAtom to true when browserFiltersAtom changes", async () => {
		const store = await createBrowserStore(
			vi.fn(async (req) =>
				req.command.case === "list"
					? listResponse(["Beatles", "Miles Davis"])
					: searchResponse(),
			),
		);

		const unsubscribe = store.sub(syncBrowserLoadingEffectAtom, () => {});
		await flush();
		store.set(setIsBrowserLoadingActionAtom, false);
		expect(store.get(isBrowserLoadingAtom)).toBe(false);

		store.set(searchParamsAtom, encodeArtistSelection("Miles Davis"));
		expect(store.get(isBrowserLoadingAtom)).toBe(true);

		await flush();
		unsubscribe();
	});

	it("clears isBrowserLoadingAtom from true to false when a fetch rejects", async () => {
		let rejectSearch: (reason?: unknown) => void = () => {};
		const store = await createBrowserStore(
			vi.fn((req) => {
				if (req.command.case === "list") {
					return Promise.resolve(listResponse(["Beatles"]));
				}
				return new Promise<never>((_resolve, reject) => {
					rejectSearch = reject;
				});
			}),
		);

		const unsubscribe = store.sub(syncBrowserLoadingEffectAtom, () => {});
		expect(store.get(isBrowserLoadingAtom)).toBe(true);

		rejectSearch(new Error("MPD connection error"));
		await flush();

		expect(store.get(isBrowserLoadingAtom)).toBe(false);

		unsubscribe();
	});
});
