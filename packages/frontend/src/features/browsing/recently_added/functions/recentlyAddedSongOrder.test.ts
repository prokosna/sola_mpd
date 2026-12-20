import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import { sortRecentlyAddedSongs } from "./recentlyAddedSongOrder";

function createSong(path: string, addedAt?: Date): Song {
	return create(SongSchema, {
		path,
		metadata:
			addedAt === undefined
				? {}
				: {
						[Song_MetadataTag.ADDED_AT]: create(Song_MetadataValueSchema, {
							value: { case: "timestamp", value: timestampFromDate(addedAt) },
						}),
					},
	});
}

function paths(songs: Song[]): string[] {
	return songs.map((song) => song.path);
}

describe("sortRecentlyAddedSongs", () => {
	it("orders newer local days first", () => {
		const songs = [
			createSong("/old.mp3", new Date(2026, 4, 1, 12, 0)),
			createSong("/new.mp3", new Date(2026, 4, 3, 12, 0)),
			createSong("/mid.mp3", new Date(2026, 4, 2, 12, 0)),
		];
		expect(paths(sortRecentlyAddedSongs(songs))).toEqual([
			"/new.mp3",
			"/mid.mp3",
			"/old.mp3",
		]);
	});

	it("separates 23:59 and 00:01 on adjacent local days", () => {
		const songs = [
			createSong("/a-late.mp3", new Date(2026, 4, 1, 23, 59)),
			createSong("/z-early.mp3", new Date(2026, 4, 2, 0, 1)),
		];
		expect(paths(sortRecentlyAddedSongs(songs))).toEqual([
			"/z-early.mp3",
			"/a-late.mp3",
		]);
	});

	it("orders songs of the same day by path, not by time", () => {
		const songs = [
			createSong("/b.mp3", new Date(2026, 4, 2, 9, 0)),
			createSong("/c.mp3", new Date(2026, 4, 2, 9, 1)),
			createSong("/a.mp3", new Date(2026, 4, 2, 23, 0)),
		];
		expect(paths(sortRecentlyAddedSongs(songs))).toEqual([
			"/a.mp3",
			"/b.mp3",
			"/c.mp3",
		]);
	});

	it("puts songs without ADDED_AT last, ordered by path", () => {
		const songs = [
			createSong("/y.mp3"),
			createSong("/x.mp3", new Date(2026, 4, 2, 9, 0)),
			createSong("/b.mp3"),
		];
		expect(paths(sortRecentlyAddedSongs(songs))).toEqual([
			"/x.mp3",
			"/b.mp3",
			"/y.mp3",
		]);
	});

	it("does not mutate the input", () => {
		const songs = [
			createSong("/b.mp3", new Date(2026, 4, 1)),
			createSong("/a.mp3", new Date(2026, 4, 2)),
		];
		const before = paths(songs);
		sortRecentlyAddedSongs(songs);
		expect(paths(songs)).toEqual(before);
	});
});
