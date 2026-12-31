import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import type { SubsonicSong } from "../types/subsonicTypes.js";
import {
	diffResolvedSongs,
	diffSongs,
	matchesSubsonicSong,
} from "./subsonicFunctions.js";

const createSong = (title: string, artist: string, album: string): Song => {
	return create(SongSchema, {
		metadata: {
			[Song_MetadataTag.TITLE]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: title }),
				},
			}),
			[Song_MetadataTag.ARTIST]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: artist }),
				},
			}),
			[Song_MetadataTag.ALBUM]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: album }),
				},
			}),
		},
	});
};

const createSubsonicSong = (
	title: string,
	artist: string,
	album: string,
): SubsonicSong => ({
	id: "1",
	title,
	artist,
	album,
});

describe("diffResolvedSongs", () => {
	it("returns empty array when resolved and existing Subsonic song IDs match", () => {
		const songs: SubsonicSong[] = [{ id: "s1" }, { id: "s2" }];
		expect(diffResolvedSongs(songs, songs)).toEqual([]);
	});

	it("returns trailing songs when resolved extends existing prefix", () => {
		const s1: SubsonicSong = { id: "s1" };
		const s2: SubsonicSong = { id: "s2" };
		const s3: SubsonicSong = { id: "s3" };
		expect(diffResolvedSongs([s1, s2, s3], [s1, s2])).toEqual([s3]);
	});

	it("returns undefined when IDs diverge or existing is longer", () => {
		const s1: SubsonicSong = { id: "s1" };
		const s2: SubsonicSong = { id: "s2" };
		expect(diffResolvedSongs([s1], [s2])).toBeUndefined();
		expect(diffResolvedSongs([s1], [s1, s2])).toBeUndefined();
	});
});

describe("diffSongs", () => {
	it("returns empty array when target and existing songs match exactly", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing = [createSubsonicSong("A", "Artist1", "Album1")];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([]);
	});

	it("returns new songs when targets extend existing songs", () => {
		const song1 = createSong("A", "Artist1", "Album1");
		const song2 = createSong("B", "Artist2", "Album2");
		const targets = [song1, song2];
		const existing = [createSubsonicSong("A", "Artist1", "Album1")];

		const result = diffSongs(targets, existing);

		expect(result).toHaveLength(1);
		expect(result).toEqual([song2]);
	});

	it("returns undefined when existing songs don't match target songs", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing = [createSubsonicSong("B", "Artist2", "Album2")];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("returns undefined when existing has more songs than target", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing = [
			createSubsonicSong("A", "Artist1", "Album1"),
			createSubsonicSong("B", "Artist2", "Album2"),
		];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("returns all target songs when existing is empty", () => {
		const song1 = createSong("A", "Artist1", "Album1");
		const targets = [song1];
		const existing: SubsonicSong[] = [];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([song1]);
	});

	it("returns empty array when both arrays are empty", () => {
		const result = diffSongs([], []);

		expect(result).toEqual([]);
	});

	it("returns undefined when a song in the middle doesn't match", () => {
		const targets = [
			createSong("A", "Artist1", "Album1"),
			createSong("B", "Artist2", "Album2"),
		];
		const existing = [
			createSubsonicSong("A", "Artist1", "Album1"),
			createSubsonicSong("C", "Artist3", "Album3"),
		];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("returns undefined when only artist differs", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing = [createSubsonicSong("A", "DifferentArtist", "Album1")];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("returns undefined when only album differs", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing = [createSubsonicSong("A", "Artist1", "DifferentAlbum")];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("treats songs without tags on both sides as equal", () => {
		const targets = [create(SongSchema, {})];
		const existing: SubsonicSong[] = [{ id: "1" }];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([]);
	});

	it("treats a missing Subsonic tag as an empty string", () => {
		const targets = [createSong("A", "", "")];
		const existing: SubsonicSong[] = [{ id: "1", title: "A" }];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([]);
	});

	it("returns undefined when a missing Subsonic tag has a non-empty target", () => {
		const targets = [createSong("A", "Artist1", "Album1")];
		const existing: SubsonicSong[] = [{ id: "1", title: "A" }];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("treats an empty MPD tag as a wildcard matching populated Subsonic tags", () => {
		const targets = [createSong("A", "Artist1", "")];
		const existing: SubsonicSong[] = [
			createSubsonicSong("A", "Artist1", "Greatest Hits"),
		];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([]);
	});

	it("does not match an untagged MPD song against a tagged Subsonic song", () => {
		const targets = [create(SongSchema, {})];
		const existing: SubsonicSong[] = [
			createSubsonicSong("A", "Artist1", "Album1"),
		];

		const result = diffSongs(targets, existing);

		expect(result).toBeUndefined();
	});

	it("treats Navidrome unknown placeholders as empty when diffing untagged MPD songs", () => {
		const targets = [createSong("A", "", "")];
		const existing = [
			createSubsonicSong("A", "[Unknown Artist]", "[Unknown Album]"),
		];

		const result = diffSongs(targets, existing);

		expect(result).toEqual([]);
	});
});

describe("matchesSubsonicSong", () => {
	it("does not match when MPD title is empty even if artist and album match", () => {
		const song = createSong("", "Artist1", "Album1");
		const candidate = createSubsonicSong("Track 1", "Artist1", "Album1");

		expect(matchesSubsonicSong(song, candidate)).toBe(false);
	});

	it("does not match a title-only MPD song against a candidate with artist or album", () => {
		const song = createSong("A", "", "");
		const candidate = createSubsonicSong("A", "Artist1", "Album1");

		expect(matchesSubsonicSong(song, candidate)).toBe(false);
	});

	it("matches when title and album match and MPD artist is empty", () => {
		const song = createSong("A", "", "Compilation");
		const candidate = createSubsonicSong("A", "Artist1", "Compilation");

		expect(matchesSubsonicSong(song, candidate)).toBe(true);
	});

	it("matches a title-only MPD song against Navidrome unknown placeholders", () => {
		const song = createSong("A", "", "");
		const candidate = createSubsonicSong(
			"A",
			"[Unknown Artist]",
			"[Unknown Album]",
		);

		expect(matchesSubsonicSong(song, candidate)).toBe(true);
	});

	it("still rejects a title-only MPD song when candidate has a real artist", () => {
		const song = createSong("A", "", "");
		const candidate = createSubsonicSong("A", "Real Artist", "[Unknown Album]");

		expect(matchesSubsonicSong(song, candidate)).toBe(false);
	});
});
