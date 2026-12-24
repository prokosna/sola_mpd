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
	formatCompactSongInformationLines,
	formatSongInformationLines,
} from "./playerInformation";

const ALL_TAGS = [
	Song_MetadataTag.TITLE,
	Song_MetadataTag.ALBUM,
	Song_MetadataTag.ARTIST,
	Song_MetadataTag.ALBUM_ARTIST,
	Song_MetadataTag.COMPOSER,
	Song_MetadataTag.DATE,
	Song_MetadataTag.NAME,
];

function createStringValue(value: string) {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value }),
		},
	});
}

function createSong(values: Partial<Record<Song_MetadataTag, string>> = {}) {
	const metadata: Record<
		number,
		ReturnType<typeof create<typeof Song_MetadataValueSchema>>
	> = {};
	for (const tag of ALL_TAGS) {
		metadata[tag] = createStringValue(values[tag] ?? "");
	}
	return create(SongSchema, { metadata });
}

describe("playerInformation", () => {
	describe("formatSongInformationLines", () => {
		it("should return 'Not playing' when song is undefined", () => {
			const result = formatSongInformationLines(undefined);
			expect(result.firstLine).toBe("Not playing");
			expect(result.secondLine).toBe("");
			expect(result.thirdLine).toBe("");
		});

		it("should format song with all metadata", () => {
			const song = createSong({
				[Song_MetadataTag.TITLE]: "Test Title",
				[Song_MetadataTag.ALBUM]: "Test Album",
				[Song_MetadataTag.ARTIST]: "Test Artist",
				[Song_MetadataTag.COMPOSER]: "Test Composer",
				[Song_MetadataTag.DATE]: "2024",
			});
			const result = formatSongInformationLines(song);
			expect(result.firstLine).toBe("Test Title");
			expect(result.secondLine).toBe("Test Album");
			expect(result.thirdLine).toBe("Test Artist / Test Composer (2024)");
		});

		it("should use album artist when artist is missing", () => {
			const song = createSong({
				[Song_MetadataTag.TITLE]: "Test Title",
				[Song_MetadataTag.ALBUM_ARTIST]: "Album Artist",
			});
			const result = formatSongInformationLines(song);
			expect(result.thirdLine).toBe("Album Artist");
		});

		it.each([
			[
				"Name and Title",
				{ name: "Station", title: "Now Playing" },
				["Now Playing", "Station"],
			],
			["Name only", { name: "Station", title: "" }, ["Station", ""]],
			["neither", { name: "", title: "" }, ["https://example.com/live", ""]],
			[
				"Title equal to Name",
				{ name: "Station", title: "Station" },
				["Station", ""],
			],
		])("should format a stream with %s", (_, { name, title }, expected) => {
			const song = createSong({
				[Song_MetadataTag.NAME]: name,
				[Song_MetadataTag.TITLE]: title,
			});
			song.path = "https://example.com/live";

			const result = formatSongInformationLines(song);

			expect([result.firstLine, result.secondLine]).toEqual(expected);
			expect(result.thirdLine).toBe("");
		});

		it("should keep the album and artist lines of a file:// song", () => {
			const song = createSong({
				[Song_MetadataTag.TITLE]: "Title",
				[Song_MetadataTag.ALBUM]: "Album",
				[Song_MetadataTag.ARTIST]: "Artist",
			});
			song.path = "file:///music/track.flac";

			expect(formatSongInformationLines(song)).toEqual({
				firstLine: "Title",
				secondLine: "Album",
				thirdLine: "Artist",
			});
		});

		it("should ignore NAME for a database song", () => {
			const song = createSong({
				[Song_MetadataTag.NAME]: "Station",
				[Song_MetadataTag.ALBUM]: "Album",
			});
			song.path = "music/track.flac";

			const result = formatSongInformationLines(song);

			expect([result.firstLine, result.secondLine]).toEqual(["", "Album"]);
		});
	});

	describe("formatCompactSongInformationLines", () => {
		it.each([
			[
				"a normal song",
				"music/track.flac",
				{
					[Song_MetadataTag.TITLE]: "Title",
					[Song_MetadataTag.ALBUM]: "Album",
					[Song_MetadataTag.ARTIST]: "Artist",
				},
				{ top: "Title / Album", bottom: "Artist" },
			],
			[
				"a song without an artist",
				"music/track.flac",
				{ [Song_MetadataTag.TITLE]: "Title" },
				{ top: "Title", bottom: "-" },
			],
			[
				"a stream with Title and Name",
				"https://example.com/live",
				{
					[Song_MetadataTag.TITLE]: "Now Playing",
					[Song_MetadataTag.NAME]: "Station",
				},
				{ top: "Now Playing", bottom: "Station" },
			],
			[
				"a stream with Name only",
				"https://example.com/live",
				{ [Song_MetadataTag.NAME]: "Station" },
				{ top: "Station", bottom: "" },
			],
		])("should format %s", (_, path, values, expected) => {
			const song = createSong(values);
			song.path = path;

			expect(formatCompactSongInformationLines(song)).toEqual(expected);
		});

		it("should format the not playing state", () => {
			expect(formatCompactSongInformationLines(undefined)).toEqual({
				top: "Not playing",
				bottom: "-",
			});
		});
	});
});

describe("registered station names", () => {
	const path = "http://example.com/live";
	const stations = [
		create(RadioStationSchema, { id: "a", name: "Saved", url: path }),
	];
	const song = create(SongSchema, { path });

	it("shows the name in both player layouts", () => {
		expect(formatSongInformationLines(song, stations).firstLine).toBe("Saved");
		expect(formatCompactSongInformationLines(song, stations).top).toBe("Saved");
	});
});
