import { create } from "@bufbuild/protobuf";
import { StringValueSchema, TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import {
	createSelectionMatcher,
	extractRecentlyAddedFastFilterValues,
	extractRecentlyAddedFilterValues,
	sortRecentlyAddedFilterValues,
} from "./recentlyAddedFiltering";

function createStringMetadataValue(str: string) {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value: str }),
		},
	});
}

function createTimestampMetadataValue(seconds: bigint) {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "timestamp",
			value: create(TimestampSchema, { seconds }),
		},
	});
}

function createBrowsingSong(
	path: string,
	updatedAtSeconds: bigint,
	artist: string,
) {
	return create(SongSchema, {
		path,
		metadata: {
			[Song_MetadataTag.UPDATED_AT]:
				createTimestampMetadataValue(updatedAtSeconds),
			[Song_MetadataTag.ARTIST]: createStringMetadataValue(artist),
			[Song_MetadataTag.ALBUM]: createStringMetadataValue("Album"),
			[Song_MetadataTag.ALBUM_ARTIST]: createStringMetadataValue(artist),
			[Song_MetadataTag.COMPOSER]: createStringMetadataValue("Composer"),
			[Song_MetadataTag.GENRE]: createStringMetadataValue("Genre"),
		},
	});
}

describe("extractRecentlyAddedFilterValues", () => {
	it("should extract filter values from songs", () => {
		const songs = [
			createBrowsingSong("/a.mp3", 100n, "Artist A"),
			createBrowsingSong("/b.mp3", 200n, "Artist B"),
		];
		const result = extractRecentlyAddedFilterValues(songs);
		const artistValues = result.get(Song_MetadataTag.ARTIST);
		expect(artistValues).toBeDefined();
		expect(artistValues).toContain("Artist A");
		expect(artistValues).toContain("Artist B");
	});

	it("should order values by most recent timestamp", () => {
		const songs = [
			createBrowsingSong("/a.mp3", 100n, "Old Artist"),
			createBrowsingSong("/b.mp3", 200n, "New Artist"),
		];
		const result = extractRecentlyAddedFilterValues(songs);
		const artistValues = result.get(Song_MetadataTag.ARTIST);
		expect(artistValues?.[0]).toBe("New Artist");
		expect(artistValues?.[1]).toBe("Old Artist");
	});

	it("should return empty map for empty songs", () => {
		const result = extractRecentlyAddedFilterValues([]);
		expect(result.size).toBe(0);
	});
});

function createFacetSong(path: string, artist: string, album: string) {
	return create(SongSchema, {
		path,
		metadata: {
			[Song_MetadataTag.ARTIST]: createStringMetadataValue(artist),
			[Song_MetadataTag.ALBUM]: createStringMetadataValue(album),
		},
	});
}

describe("createSelectionMatcher", () => {
	const song = createFacetSong("/a.mp3", "Artist A", "Album X");

	it("matches when there are no entries", () => {
		expect(createSelectionMatcher([])(song)).toBe(true);
	});

	it("requires every entry to match one of its values", () => {
		expect(
			createSelectionMatcher([
				{ tag: Song_MetadataTag.ARTIST, values: ["Artist B", "Artist A"] },
				{ tag: Song_MetadataTag.ALBUM, values: ["Album X"] },
			])(song),
		).toBe(true);
		expect(
			createSelectionMatcher([
				{ tag: Song_MetadataTag.ARTIST, values: ["Artist A"] },
				{ tag: Song_MetadataTag.ALBUM, values: ["Album Y"] },
			])(song),
		).toBe(false);
	});

	it("compares exact strings", () => {
		expect(
			createSelectionMatcher([
				{ tag: Song_MetadataTag.ARTIST, values: ["artist a"] },
			])(song),
		).toBe(false);
	});
});

describe("extractRecentlyAddedFastFilterValues", () => {
	const tags = [Song_MetadataTag.ARTIST, Song_MetadataTag.ALBUM];

	it("emits values in first-seen order from a recency-sorted song list", () => {
		const songs = [
			createFacetSong("/0.mp3", "Artist B", "Album 1"),
			createFacetSong("/1.mp3", "Artist A", "Album 2"),
			createFacetSong("/2.mp3", "Artist B", "Album 3"),
		];
		const result = extractRecentlyAddedFastFilterValues(songs, tags, []);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual([
			"Artist B",
			"Artist A",
		]);
	});

	it("skips empty values and dedupes per tag", () => {
		const songs = [
			createFacetSong("/a.mp3", "", "Album 1"),
			createFacetSong("/b.mp3", "Artist A", "Album 1"),
			createFacetSong("/c.mp3", "Artist A", "Album 2"),
		];
		const result = extractRecentlyAddedFastFilterValues(songs, tags, []);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual(["Artist A"]);
		expect(result.get(Song_MetadataTag.ALBUM)).toEqual(["Album 1", "Album 2"]);
	});

	it("returns an entry for every requested tag even when empty", () => {
		const result = extractRecentlyAddedFastFilterValues([], tags, []);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual([]);
		expect(result.get(Song_MetadataTag.ALBUM)).toEqual([]);
	});

	it("narrows an unselected panel by the whole selection", () => {
		const songs = [
			createFacetSong("/0.mp3", "Artist A", "Album 1"),
			createFacetSong("/1.mp3", "Artist B", "Album 2"),
			createFacetSong("/2.mp3", "Artist A", "Album 3"),
		];
		const result = extractRecentlyAddedFastFilterValues(songs, tags, [
			{ tag: Song_MetadataTag.ARTIST, values: ["Artist A"] },
		]);
		expect(result.get(Song_MetadataTag.ALBUM)).toEqual(["Album 1", "Album 3"]);
	});

	it("keeps the earliest-selected panel unfiltered and narrows later ones by earlier picks", () => {
		const songs = [
			createFacetSong("/0.mp3", "Artist A", "Album 1"),
			createFacetSong("/1.mp3", "Artist B", "Album 2"),
			createFacetSong("/2.mp3", "Artist A", "Album 3"),
		];
		const result = extractRecentlyAddedFastFilterValues(songs, tags, [
			{ tag: Song_MetadataTag.ARTIST, values: ["Artist A"] },
			{ tag: Song_MetadataTag.ALBUM, values: ["Album 3"] },
		]);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual([
			"Artist A",
			"Artist B",
		]);
		expect(result.get(Song_MetadataTag.ALBUM)).toEqual(["Album 1", "Album 3"]);
	});

	it("honours selection chronology rather than panel order", () => {
		const songs = [
			createFacetSong("/0.mp3", "Artist A", "Album 1"),
			createFacetSong("/1.mp3", "Artist B", "Album 1"),
			createFacetSong("/2.mp3", "Artist A", "Album 2"),
		];
		const result = extractRecentlyAddedFastFilterValues(songs, tags, [
			{ tag: Song_MetadataTag.ALBUM, values: ["Album 2"] },
			{ tag: Song_MetadataTag.ARTIST, values: ["Artist A"] },
		]);
		expect(result.get(Song_MetadataTag.ALBUM)).toEqual(["Album 1", "Album 2"]);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual(["Artist A"]);
	});
});

describe("sortRecentlyAddedFilterValues", () => {
	it("should sort filter values based on all sorted values order", () => {
		const filterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, ["B", "A"]],
		]);
		const allSortedFilterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, ["A", "B", "C"]],
		]);
		const result = sortRecentlyAddedFilterValues(
			filterValues,
			allSortedFilterValues,
		);
		const artistValues = result.get(Song_MetadataTag.ARTIST);
		expect(artistValues).toEqual(["A", "B"]);
	});

	it("should return empty array when filter values are empty", () => {
		const filterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, []],
		]);
		const allSortedFilterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, ["A", "B"]],
		]);
		const result = sortRecentlyAddedFilterValues(
			filterValues,
			allSortedFilterValues,
		);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual([]);
	});

	it("should return all sorted values when counts match", () => {
		const filterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, ["B", "A"]],
		]);
		const allSortedFilterValues = new Map<Song_MetadataTag, string[]>([
			[Song_MetadataTag.ARTIST, ["A", "B"]],
		]);
		const result = sortRecentlyAddedFilterValues(
			filterValues,
			allSortedFilterValues,
		);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual(["A", "B"]);
	});
});
