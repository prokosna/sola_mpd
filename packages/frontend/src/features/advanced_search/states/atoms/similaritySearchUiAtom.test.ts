import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import type { SimilaritySearchResult } from "../../functions/similaritySearch";
import type { AdvancedSearchClient } from "../../services/AdvancedSearchClient";
import { refreshSimilaritySearchSongsActionAtom } from "../actions/refreshSimilaritySearchSongsActionAtom";
import {
	advancedSearchEndpointAtom,
	advancedSearchQueryLimitAtom,
} from "./advancedSearchAtom";
import { advancedSearchClientAtom } from "./advancedSearchClientAtom";
import {
	similaritySearchSongsAtom,
	similaritySearchTargetSongAtom,
} from "./similaritySearchAtom";
import { isSimilaritySearchLoadingAtom } from "./similaritySearchUiAtom";

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((r) => {
		resolve = r;
	});
	return { promise, resolve };
}

function createTestStore(
	searchSimilarSongs: AdvancedSearchClient["searchSimilarSongs"],
) {
	const profile = create(MpdProfileSchema, {
		name: "Default",
		host: "localhost",
		port: 6600,
	});
	const client: AdvancedSearchClient = {
		fetchStats: vi.fn(),
		scanLibrary: vi.fn(),
		analyze: vi.fn(),
		searchTextToMusic: vi.fn(),
		searchSimilarSongs,
	};
	const store = createStore();
	store.set(mpdProfileStateAsyncAtom, {
		$typeName: "MpdProfileState",
		currentProfile: profile,
		profiles: [profile],
	});
	store.set(advancedSearchEndpointAtom, "http://lainbow:8000");
	store.set(advancedSearchQueryLimitAtom, 20);
	store.set(advancedSearchClientAtom, client);
	return store;
}

describe("isSimilaritySearchLoadingAtom", () => {
	it("clears loading when a search settles with zero matching songs", async () => {
		const first = deferred<SimilaritySearchResult>();
		const store = createTestStore(vi.fn(() => first.promise));

		store.set(
			similaritySearchTargetSongAtom,
			create(SongSchema, { path: "a.flac" }),
		);
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(true);

		first.resolve({ kind: "songs", songs: [] });
		await first.promise;
		await Promise.resolve();

		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);
		expect(store.get(similaritySearchSongsAtom)).toEqual({
			kind: "songs",
			songs: [],
		});
	});

	it("reports loading again on a subsequent search after non-empty results", async () => {
		const songA: Song = create(SongSchema, { path: "a.flac" });
		const songB: Song = create(SongSchema, { path: "b.flac" });
		const first = deferred<SimilaritySearchResult>();
		const second = deferred<SimilaritySearchResult>();
		const searchSimilarSongs = vi
			.fn<AdvancedSearchClient["searchSimilarSongs"]>()
			.mockReturnValueOnce(first.promise)
			.mockReturnValueOnce(second.promise);
		const store = createTestStore(searchSimilarSongs);

		store.set(similaritySearchTargetSongAtom, songA);
		first.resolve({ kind: "songs", songs: [songA] });
		await first.promise;
		await Promise.resolve();
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);

		store.set(similaritySearchTargetSongAtom, songB);
		store.set(refreshSimilaritySearchSongsActionAtom);
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(true);

		second.resolve({ kind: "songs", songs: [] });
		await second.promise;
		await Promise.resolve();
		expect(store.get(isSimilaritySearchLoadingAtom)).toBe(false);
	});
});
