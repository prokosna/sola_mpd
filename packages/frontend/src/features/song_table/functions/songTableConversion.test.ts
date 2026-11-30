import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import {
	convertSongForGridRowValueCompact,
	convertSongMetadataTagFromDisplayName,
	convertSongMetadataTagToDisplayName,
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
});
