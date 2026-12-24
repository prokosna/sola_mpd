import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import {
	convertSongForGridRowValue,
	convertSongForGridRowValueCompact,
	convertSongMetadataForGridRowValue,
	convertSongMetadataTagFromDisplayName,
	convertSongMetadataTagToDisplayName,
	SONG_METADATA_FORMATTERS,
} from "./songTableConversion";

describe("songTableConversion", () => {
	describe("convertSongMetadataTagToDisplayName", () => {
		it("should convert single-word tag", () => {
			expect(convertSongMetadataTagToDisplayName(Song_MetadataTag.TITLE)).toBe(
				"Title",
			);
		});

		it("should convert multi-word tag", () => {
			expect(
				convertSongMetadataTagToDisplayName(Song_MetadataTag.ALBUM_ARTIST),
			).toBe("Album Artist");
		});
	});

	describe("convertSongMetadataTagFromDisplayName", () => {
		it("should convert display name back to tag", () => {
			expect(convertSongMetadataTagFromDisplayName("Title")).toBe(
				Song_MetadataTag.TITLE,
			);
		});

		it("should convert multi-word display name", () => {
			expect(convertSongMetadataTagFromDisplayName("Album Artist")).toBe(
				Song_MetadataTag.ALBUM_ARTIST,
			);
		});

		it("should return undefined for unknown display name", () => {
			expect(
				convertSongMetadataTagFromDisplayName("Not A Real Tag"),
			).toBeUndefined();
		});
	});

	describe("convertSongForGridRowValueCompact", () => {
		it("falls back to albumArtist and then '-' when artist is empty", () => {
			const withAlbumArtist = create(SongSchema, {
				path: "/a.flac",
				metadata: {
					[Song_MetadataTag.ALBUM]: create(Song_MetadataValueSchema, {
						value: {
							case: "stringValue",
							value: create(StringValueSchema, { value: "Comp" }),
						},
					}),
					[Song_MetadataTag.ALBUM_ARTIST]: create(Song_MetadataValueSchema, {
						value: {
							case: "stringValue",
							value: create(StringValueSchema, { value: "Various Artists" }),
						},
					}),
				},
			});
			expect(
				convertSongForGridRowValueCompact(withAlbumArtist).secondLine,
			).toBe("Comp / Various Artists");

			const withNeither = create(SongSchema, { path: "/b.flac" });
			expect(convertSongForGridRowValueCompact(withNeither).secondLine).toBe(
				"-",
			);
		});
	});

	describe("convertSongForGridRowValueCompact with streams", () => {
		const path = "https://example.com/live";

		function createStream(name: string, title: string) {
			const stringValue = (value: string) =>
				create(Song_MetadataValueSchema, {
					value: {
						case: "stringValue",
						value: create(StringValueSchema, { value }),
					},
				});
			return create(SongSchema, {
				path,
				metadata: {
					[Song_MetadataTag.NAME]: stringValue(name),
					[Song_MetadataTag.TITLE]: stringValue(title),
				},
			});
		}

		it.each([
			["Name and Title", "Station", "Now Playing", "Now Playing", "Station"],
			["Name only", "Station", "", "Station", ""],
			["neither", "", "", path, ""],
			["Title equal to Name", "Station", "Station", "Station", ""],
		])("formats a stream with %s", (_, name, title, firstLine, secondLine) => {
			expect(
				convertSongForGridRowValueCompact(createStream(name, title)),
			).toEqual({ firstLine, secondLine });
		});
	});

	describe("SONG_METADATA_FORMATTERS", () => {
		it("renders an empty Time cell for an unknown duration", () => {
			const format = SONG_METADATA_FORMATTERS[Song_MetadataTag.TIME];
			expect(format?.({ value: undefined } as never)).toBe("");
		});
	});

	describe("convertSongMetadataForGridRowValue", () => {
		it("returns no value for a song without the tag", () => {
			expect(
				convertSongMetadataForGridRowValue(Song_MetadataTag.NAME, undefined),
			).toEqual(["Name", undefined]);
		});
	});
});

describe("convertSongForGridRowValueCompact with stations", () => {
	it("shows the registered station name", () => {
		const path = "http://example.com/live";
		const stations = [
			create(RadioStationSchema, { id: "a", name: "Saved", url: path }),
		];
		expect(
			convertSongForGridRowValueCompact(create(SongSchema, { path }), stations),
		).toEqual({ firstLine: "Saved", secondLine: "" });
	});
});

describe("convertSongForGridRowValue", () => {
	const path = "http://example.com/live";
	const tags = [Song_MetadataTag.TITLE, Song_MetadataTag.ARTIST];
	const stations = [
		create(RadioStationSchema, { id: "a", name: "Saved", url: path }),
	];
	const stringValue = (value: string) =>
		create(Song_MetadataValueSchema, {
			value: {
				case: "stringValue",
				value: create(StringValueSchema, { value }),
			},
		});

	it.each([
		["a registered station URL", {}, stations, "Saved"],
		[
			"a Name tag",
			{ [Song_MetadataTag.NAME]: stringValue("Station") },
			[],
			"Station",
		],
		["no tags and no station", {}, [], path],
		[
			"a Title tag",
			{ [Song_MetadataTag.TITLE]: stringValue("Now Playing") },
			stations,
			"Now Playing",
		],
	])("titles a stream with %s", (_, metadata, registered, title) => {
		const song = create(SongSchema, { path, metadata });
		expect(convertSongForGridRowValue(song, tags, registered)).toEqual({
			Title: title,
			Artist: undefined,
		});
	});

	it("keeps the tag values of a normal song", () => {
		const song = create(SongSchema, {
			path: "a.flac",
			metadata: { [Song_MetadataTag.ARTIST]: stringValue("Artist") },
		});
		expect(convertSongForGridRowValue(song, tags, stations)).toEqual({
			Title: undefined,
			Artist: "Artist",
		});
	});
});
