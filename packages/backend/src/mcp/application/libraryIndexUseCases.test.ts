import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { LibraryIndex } from "../services/LibraryIndex.js";
import { LibraryIndexSqlite } from "../services/LibraryIndexSqlite.js";
import { ensureLibraryIndexUseCase } from "./libraryIndexUseCases.js";

function makeProfile(name = "test", port = 6600) {
	return create(MpdProfileSchema, {
		name,
		host: "localhost",
		port,
	});
}

function makeListAllSongsResponse(songs: Song[]): MpdResponse {
	return create(MpdResponseSchema, {
		command: { case: "listAllSongs", value: { songs } },
	});
}

function makeMpdClient(songs: Song[]): MpdClient {
	return {
		execute: vi.fn(async (_req: MpdRequest) => makeListAllSongsResponse(songs)),
		executeBulk: vi.fn(async () => undefined),
		subscribe: vi.fn(async () => () => undefined),
		unsubscribe: vi.fn(async () => true),
	};
}

function makeIndex(refreshReturn = true): LibraryIndex {
	const index: LibraryIndex = {
		forProfile: vi.fn(() => index),
		refreshIfNeeded: vi.fn(() => refreshReturn),
		stats: vi.fn(() => ({
			song_count: 0,
			last_built_at: null,
			last_source_signature: null,
		})),
		topByTag: vi.fn(() => ({ rows: [], distinct_values_seen: 0 })),
		breakdown: vi.fn(() => ({ rows: [], distinct_values_seen: 0 })),
		formatDistribution: vi.fn(() => ({ rows: [], distinct_values_seen: 0 })),
		decadeBreakdown: vi.fn(() => ({ rows: [], distinct_values_seen: 0 })),
		recentlyAddedByArtist: vi.fn(() => ({
			rows: [],
			distinct_values_seen: 0,
		})),
		artistSummary: vi.fn(() => undefined),
		findArtistCandidates: vi.fn(() => []),
		querySql: vi.fn(() => ({
			columns: [],
			rows: [],
			row_count: 0,
			truncated: false,
		})),
		describe: vi.fn(() => ({ sql_schema: "", notes: "" })),
		close: vi.fn(),
	};
	return index;
}

describe("ensureLibraryIndexUseCase", () => {
	it("passes the fetched song list to LibraryIndex.refreshIfNeeded", async () => {
		const songs = [create(SongSchema, { path: "a" })];
		const mpdClient = makeMpdClient(songs);
		const libraryIndex = makeIndex(true);

		const result = await ensureLibraryIndexUseCase({
			profile: makeProfile(),
			mpdClient,
			libraryIndex,
		});

		expect(mpdClient.execute).toHaveBeenCalledOnce();
		// MpdResponse.create may wrap the array; verify identity via the spy
		// argument rather than against the input array.
		expect(libraryIndex.refreshIfNeeded).toHaveBeenCalledOnce();
		const refreshArg = (
			libraryIndex.refreshIfNeeded as ReturnType<typeof vi.fn>
		).mock.calls[0][0];
		expect(result.songs).toBe(refreshArg);
		expect(result.songs).toEqual(songs);
		expect(result.rebuilt).toBe(true);
	});

	it("propagates rebuilt=false when index reports no-op", async () => {
		const songs: Song[] = [];
		const result = await ensureLibraryIndexUseCase({
			profile: makeProfile(),
			mpdClient: makeMpdClient(songs),
			libraryIndex: makeIndex(false),
		});
		expect(result.rebuilt).toBe(false);
	});

	it("skips rebuilding LibraryIndexSqlite when MpdResponse wraps the same cached Song instances", async () => {
		const songs = [
			create(SongSchema, { path: "a.flac" }),
			create(SongSchema, { path: "b.flac" }),
		];
		const mpdClient = makeMpdClient(songs);
		const libraryIndex = new LibraryIndexSqlite();
		try {
			const first = await ensureLibraryIndexUseCase({
				profile: makeProfile(),
				mpdClient,
				libraryIndex,
			});
			const second = await ensureLibraryIndexUseCase({
				profile: makeProfile(),
				mpdClient,
				libraryIndex,
			});

			expect(first.songs).not.toBe(second.songs);
			expect(first.rebuilt).toBe(true);
			expect(second.rebuilt).toBe(false);
		} finally {
			libraryIndex.close();
		}
	});

	it("keeps separate SQLite mirrors per MPD profile without thrashing", async () => {
		const homeSongs = [create(SongSchema, { path: "home.flac" })];
		const studioSongs = [
			create(SongSchema, { path: "studio1.flac" }),
			create(SongSchema, { path: "studio2.flac" }),
		];
		const mpdClient: MpdClient = {
			execute: vi.fn(async (req: MpdRequest) =>
				makeListAllSongsResponse(
					req.profile?.name === "studio" ? studioSongs : homeSongs,
				),
			),
			executeBulk: vi.fn(async () => undefined),
			subscribe: vi.fn(async () => () => undefined),
			unsubscribe: vi.fn(async () => true),
		};
		const libraryIndex = new LibraryIndexSqlite();
		try {
			const homeFirst = await ensureLibraryIndexUseCase({
				profile: makeProfile("home", 6600),
				mpdClient,
				libraryIndex,
			});
			const studioFirst = await ensureLibraryIndexUseCase({
				profile: makeProfile("studio", 6601),
				mpdClient,
				libraryIndex,
			});
			const homeSecond = await ensureLibraryIndexUseCase({
				profile: makeProfile("home", 6600),
				mpdClient,
				libraryIndex,
			});

			expect(homeFirst.rebuilt).toBe(true);
			expect(studioFirst.rebuilt).toBe(true);
			expect(homeSecond.rebuilt).toBe(false);
			expect(homeSecond.index.stats().song_count).toBe(1);
			expect(studioFirst.index.stats().song_count).toBe(2);
		} finally {
			libraryIndex.close();
		}
	});
});
