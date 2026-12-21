import { create } from "@bufbuild/protobuf";
import { FloatValueSchema, StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { SongTableColumnSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { describe, expect, it } from "vitest";

import type { GlobalFilter } from "../types/globalFilter";
import {
	filterSongsByGlobalFilter,
	filterStringsByGlobalFilter,
	matchesGlobalFilter,
} from "./globalFilterFiltering";
import { convertGlobalFilterTextToTerms } from "./globalFilterTerms";

function createMetadataValue(str: string) {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value: str }),
		},
	});
}

function createSong(title: string, artist: string) {
	return create(SongSchema, {
		path: `/${title}.mp3`,
		metadata: {
			[Song_MetadataTag.TITLE]: createMetadataValue(title),
			[Song_MetadataTag.ARTIST]: createMetadataValue(artist),
		},
	});
}

const titleColumn = create(SongTableColumnSchema, {
	tag: Song_MetadataTag.TITLE,
});
const artistColumn = create(SongTableColumnSchema, {
	tag: Song_MetadataTag.ARTIST,
});
const targetColumns = [titleColumn, artistColumn];

function include(...includeTerms: string[]): GlobalFilter {
	return { includeTerms, excludeTerms: [] };
}

function exclude(...excludeTerms: string[]): GlobalFilter {
	return { includeTerms: [], excludeTerms };
}

describe("matchesGlobalFilter", () => {
	it("should return true when all include terms match", () => {
		const song = createSong("Hello World", "John");
		expect(
			matchesGlobalFilter(song, include("hello", "john"), targetColumns),
		).toBe(true);
	});

	it("should return false when an include term does not match", () => {
		const song = createSong("Hello World", "John");
		expect(
			matchesGlobalFilter(song, include("hello", "jane"), targetColumns),
		).toBe(false);
	});

	it("should match accent-insensitively", () => {
		const song = createSong("Café", "Artíst");
		expect(
			matchesGlobalFilter(song, include("cafe", "artist"), targetColumns),
		).toBe(true);
	});

	it("should match the time as the song table displays it", () => {
		const song = createSong("Title", "Artist");
		song.metadata[Song_MetadataTag.TIME] = create(Song_MetadataValueSchema, {
			value: {
				case: "floatValue",
				value: create(FloatValueSchema, { value: 202.36 }),
			},
		});
		const columns = [
			titleColumn,
			create(SongTableColumnSchema, { tag: Song_MetadataTag.TIME }),
		];
		expect(matchesGlobalFilter(song, include("3:22"), columns)).toBe(true);
		expect(matchesGlobalFilter(song, include("202"), columns)).toBe(false);
		expect(matchesGlobalFilter(song, exclude("3:22"), columns)).toBe(false);
	});

	it("should match everything for empty terms", () => {
		const song = createSong("Hello", "World");
		expect(matchesGlobalFilter(song, include(), targetColumns)).toBe(true);
	});

	it("should hide a song containing any exclude term", () => {
		const song = createSong("Hello", "World");
		expect(
			matchesGlobalFilter(song, exclude("nope", "world"), targetColumns),
		).toBe(false);
		expect(matchesGlobalFilter(song, exclude("nope"), targetColumns)).toBe(
			true,
		);
	});

	it("should let exclude win over include", () => {
		const song = createSong("Hello", "World");
		expect(
			matchesGlobalFilter(
				song,
				{ includeTerms: ["hello"], excludeTerms: ["world"] },
				targetColumns,
			),
		).toBe(false);
	});

	it("should match a phrase within one column but not across columns", () => {
		const song = createSong("Off Vocal", "Band");
		expect(matchesGlobalFilter(song, include("off vocal"), targetColumns)).toBe(
			true,
		);
		expect(
			matchesGlobalFilter(song, include("vocal band"), targetColumns),
		).toBe(false);
		expect(
			matchesGlobalFilter(song, exclude("vocal band"), targetColumns),
		).toBe(true);
	});
});

describe("filterSongsByGlobalFilter", () => {
	const songs = [
		createSong("Alpha", "Bob"),
		createSong("Beta", "Alice"),
		createSong("Gamma", "Bob"),
	];

	it("should return the same songs when both term lists are empty", () => {
		expect(filterSongsByGlobalFilter(songs, include(), targetColumns)).toBe(
			songs,
		);
	});

	it("should keep songs matching all include terms", () => {
		const result = filterSongsByGlobalFilter(
			songs,
			include("bob"),
			targetColumns,
		);
		expect(result.map((s) => s.path)).toEqual(["/Alpha.mp3", "/Gamma.mp3"]);
		expect(
			filterSongsByGlobalFilter(songs, include("bob", "gam"), targetColumns),
		).toHaveLength(1);
	});

	it("should return empty array when no songs match", () => {
		expect(
			filterSongsByGlobalFilter(songs, include("nonexistent"), targetColumns),
		).toHaveLength(0);
	});

	it("should drop songs matching any exclude term", () => {
		const result = filterSongsByGlobalFilter(
			songs,
			exclude("alpha", "alice"),
			targetColumns,
		);
		expect(result.map((s) => s.path)).toEqual(["/Gamma.mp3"]);
	});

	it("should combine include and exclude with exclude winning", () => {
		const result = filterSongsByGlobalFilter(
			songs,
			{ includeTerms: ["bob"], excludeTerms: ["gamma"] },
			targetColumns,
		);
		expect(result.map((s) => s.path)).toEqual(["/Alpha.mp3"]);
	});

	it("should filter by accented terms typed without diacritics", () => {
		const song = createSong("Café Music", "Antonín Dvořák");
		expect(
			filterSongsByGlobalFilter(
				[song],
				include(...convertGlobalFilterTextToTerms("Café Dvořák")),
				targetColumns,
			),
		).toEqual([song]);
	});
});

describe("filterStringsByGlobalFilter", () => {
	const strings = ["Apple", "Banana", "Cherry"];

	it("should return all strings when terms are empty", () => {
		expect(filterStringsByGlobalFilter(strings, [], [])).toBe(strings);
	});

	it("should filter strings matching terms", () => {
		const result = filterStringsByGlobalFilter(strings, [], ["app"]);
		expect(result).toEqual(["Apple"]);
	});

	it("should always include shouldInclude strings", () => {
		const result = filterStringsByGlobalFilter(strings, ["Cherry"], ["app"]);
		expect(result).toEqual(["Apple", "Cherry"]);
	});

	it("should match accent-insensitively", () => {
		const accented = ["Café", "Téa", "Water"];
		const result = filterStringsByGlobalFilter(accented, [], ["cafe"]);
		expect(result).toEqual(["Café"]);
	});

	it("should not hide values by exclude terms, which value lists never receive", () => {
		const filter: GlobalFilter = {
			includeTerms: [],
			excludeTerms: ["apple"],
		};
		expect(filterStringsByGlobalFilter(strings, [], filter.includeTerms)).toBe(
			strings,
		);
	});
});
