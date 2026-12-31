import { create } from "@bufbuild/protobuf";
import {
	type AdvancedSearchResponse,
	AdvancedSearchResponseSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import {
	type DeviceSettingsRepository,
	deviceSettingsRepositoryAtom,
} from "../../../common";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { workspaceSettingsAsyncAtom } from "../../../workspace_settings/states/atoms/workspaceSettingsAtom";
import type { AdvancedSearchClient } from "../../services/AdvancedSearchClient";
import { refreshSimilaritySearchSongsActionAtom } from "../actions/refreshSimilaritySearchSongsActionAtom";
import { setAdvancedSearchQueryLimitActionAtom } from "../actions/setAdvancedSearchQueryLimitActionAtom";
import { advancedSearchClientAtom } from "./advancedSearchClientAtom";
import {
	similaritySearchSongsAtom,
	similaritySearchTargetSongAtom,
} from "./similaritySearchAtom";
import { isSimilaritySearchLoadingAtom } from "./similaritySearchUiAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((r) => {
		resolve = r;
	});
	return { promise, resolve };
}

function songsResponse(songs: Song[]): AdvancedSearchResponse {
	return create(AdvancedSearchResponseSchema, {
		command: {
			case: "similaritySearch",
			value: {
				songList: { songs },
			},
		},
	});
}

function createTestStore(command: AdvancedSearchClient["command"]) {
	const profile = create(MpdProfileSchema, {
		name: "Default",
		host: "localhost",
		port: 6600,
	});
	const deviceSettingsRepository: DeviceSettingsRepository = {
		get: ((_key: string, defaultValue?: unknown) =>
			defaultValue) as DeviceSettingsRepository["get"],
		set: vi.fn() as DeviceSettingsRepository["set"],
		remove: vi.fn() as DeviceSettingsRepository["remove"],
		listKeys: vi.fn(() => []) as DeviceSettingsRepository["listKeys"],
	};
	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, deviceSettingsRepository);
	store.set(
		mpdProfileStateAsyncAtom,
		create(MpdProfileStateSchema, {
			currentProfile: profile,
			profiles: [profile],
		}),
	);
	store.set(
		workspaceSettingsAsyncAtom,
		create(WorkspaceSettingsSchema, {
			advancedSearch: { endpoint: "http://lainbow:8000" },
		}),
	);
	store.set(setAdvancedSearchQueryLimitActionAtom, 20);
	store.set(advancedSearchClientAtom, { command });
	store.sub(isSimilaritySearchLoadingAtom, () => {});
	store.sub(similaritySearchSongsAtom, () => {});
	return store;
}

describe("isSimilaritySearchLoadingAtom", () => {
	it("clears loading when a search settles with zero matching songs", async () => {
		const first = deferred<AdvancedSearchResponse>();
		const store = createTestStore(vi.fn(() => first.promise));

		store.set(
			similaritySearchTargetSongAtom,
			create(SongSchema, { path: "a.flac" }),
		);
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(true);

		first.resolve(songsResponse([]));
		await flush();

		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);
		expect(store.get(similaritySearchSongsAtom)).toEqual({
			kind: "songs",
			songs: [],
		});
	});

	it("reports loading again on a subsequent search after non-empty results", async () => {
		const songA: Song = create(SongSchema, { path: "a.flac" });
		const songB: Song = create(SongSchema, { path: "b.flac" });
		const first = deferred<AdvancedSearchResponse>();
		const second = deferred<AdvancedSearchResponse>();
		const command = vi
			.fn<AdvancedSearchClient["command"]>()
			.mockReturnValueOnce(first.promise)
			.mockReturnValueOnce(second.promise);
		const store = createTestStore(command);

		store.set(similaritySearchTargetSongAtom, songA);
		first.resolve(songsResponse([songA]));
		await flush();
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);

		store.set(similaritySearchTargetSongAtom, songB);
		store.set(refreshSimilaritySearchSongsActionAtom);
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(true);

		second.resolve(songsResponse([]));
		await flush();
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);
	});
});
