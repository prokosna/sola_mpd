import { create } from "@bufbuild/protobuf";
import {
	FloatValueSchema,
	StringValueSchema,
	timestampFromDate,
} from "@bufbuild/protobuf/wkt";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import { LibraryIndexSqlite } from "./LibraryIndexSqlite.js";

const libraryIndexSqlite = new LibraryIndexSqlite();

function makeSong(input: {
	path: string;
	artist?: string;
	album_artist?: string;
	album?: string;
	genre?: string;
	year?: string;
	track?: string;
	disc?: string;
	duration?: number;
	addedAt?: Date;
}): Song {
	const song = create(SongSchema, { path: input.path });
	const set = (tag: Song_MetadataTag, value: string) => {
		song.metadata[tag] = create(Song_MetadataValueSchema, {
			value: {
				case: "stringValue",
				value: create(StringValueSchema, { value }),
			},
		});
	};
	set(Song_MetadataTag.ARTIST, input.artist ?? "");
	set(Song_MetadataTag.ALBUM_ARTIST, input.album_artist ?? "");
	set(Song_MetadataTag.ALBUM, input.album ?? "");
	set(Song_MetadataTag.GENRE, input.genre ?? "");
	set(Song_MetadataTag.DATE, input.year ?? "");
	if (input.track !== undefined) {
		set(Song_MetadataTag.TRACK, input.track);
	}
	if (input.disc !== undefined) {
		set(Song_MetadataTag.DISC, input.disc);
	}
	song.metadata[Song_MetadataTag.DURATION] = create(Song_MetadataValueSchema, {
		value: {
			case: "floatValue",
			value: create(FloatValueSchema, { value: input.duration ?? 0 }),
		},
	});
	if (input.addedAt !== undefined) {
		song.metadata[Song_MetadataTag.ADDED_AT] = create(
			Song_MetadataValueSchema,
			{
				value: { case: "timestamp", value: timestampFromDate(input.addedAt) },
			},
		);
	}
	return song;
}

describe("LibraryIndexSqlite", () => {
	it("supports the full analytical surface against a small dataset", () => {
		const songs: Song[] = [
			makeSong({
				path: "a/1.flac",
				artist: "Aphex Twin",
				album_artist: "Aphex Twin",
				album: "Selected Ambient Works 85-92",
				genre: "Electronic",
				year: "1992",
				duration: 300,
				addedAt: new Date("2020-01-01T00:00:00Z"),
			}),
			makeSong({
				path: "a/2.flac",
				artist: "Aphex Twin",
				album_artist: "Aphex Twin",
				album: "Selected Ambient Works 85-92",
				genre: "Electronic",
				year: "1992",
				duration: 250,
				addedAt: new Date("2020-01-01T00:00:00Z"),
			}),
			makeSong({
				path: "b/1.flac",
				artist: "Squarepusher",
				album_artist: "Squarepusher",
				album: "Dostrotime",
				genre: "Electronic",
				year: "2024",
				duration: 200,
				addedAt: new Date("2026-05-09T00:00:00Z"),
			}),
			makeSong({
				path: "c/1.flac",
				artist: "Berwald",
				album: "Symphony No. 3",
				genre: "Classical",
				year: "1845",
				duration: 1800,
			}),
		];

		libraryIndexSqlite.refreshIfNeeded(songs);
		expect(libraryIndexSqlite.stats().song_count).toBe(4);

		const topArtists = libraryIndexSqlite.topByTag("artist", "count", 10);
		expect(topArtists.rows[0]).toMatchObject({
			value: "Aphex Twin",
			song_count: 2,
		});
		expect(topArtists.distinct_values_seen).toBe(3);

		const genres = libraryIndexSqlite.breakdown("genre");
		expect(genres.rows.find((g) => g.value === "Electronic")?.song_count).toBe(
			3,
		);
		expect(genres.rows.find((g) => g.value === "Classical")?.song_count).toBe(
			1,
		);
		expect(genres.distinct_values_seen).toBe(2);

		const decades = libraryIndexSqlite.decadeBreakdown();
		expect(decades.rows.find((d) => d.decade === "1990s")?.song_count).toBe(2);
		expect(decades.rows.find((d) => d.decade === "2020s")?.song_count).toBe(1);
		expect(decades.rows.find((d) => d.decade === "1840s")?.song_count).toBe(1);
		expect(decades.distinct_values_seen).toBe(decades.rows.length);

		const recent = libraryIndexSqlite.recentlyAddedByArtist({ limit: 10 });
		expect(recent.rows[0].artist).toBe("Squarepusher");
		expect(recent.rows[0].song_count).toBe(1);
		expect(recent.distinct_values_seen).toBe(recent.rows.length);

		const summary = libraryIndexSqlite.artistSummary("Aphex Twin");
		expect(summary).not.toBeNull();
		expect(summary?.song_count).toBe(2);
		expect(summary?.album_count).toBe(1);
		expect(summary?.genres).toEqual(["Electronic"]);
	});

	it("library_query_sql returns columns and rows, blocks writes", () => {
		const songs = [
			makeSong({
				path: "x/1.flac",
				artist: "Test",
				album: "A",
				duration: 60,
				addedAt: new Date("2025-01-01T00:00:00Z"),
			}),
		];
		libraryIndexSqlite.refreshIfNeeded(songs);

		const result = libraryIndexSqlite.querySql(
			"SELECT artist, COUNT(*) AS c FROM songs GROUP BY artist",
			[],
			10,
		);
		expect(result.columns).toEqual(["artist", "c"]);
		expect(result.row_count).toBeGreaterThan(0);

		// query_only blocks DML; better-sqlite3 surfaces this as a SqliteError.
		expect(() =>
			libraryIndexSqlite.querySql("DELETE FROM songs", [], 10),
		).toThrow();
	});

	it("treats out-of-range year values as unknown in decade buckets and artist range", () => {
		const songs: Song[] = [
			makeSong({ path: "z/1.flac", artist: "Sentinel", year: "9999" }),
			makeSong({ path: "z/2.flac", artist: "Sentinel", year: "0" }),
			makeSong({ path: "z/3.flac", artist: "Sentinel", year: "1975" }),
		];
		libraryIndexSqlite.refreshIfNeeded(songs);

		const decades = libraryIndexSqlite.decadeBreakdown();
		expect(decades.rows.find((d) => d.decade === "9990s")).toBeUndefined();
		expect(decades.rows.find((d) => d.decade === "0s")).toBeUndefined();
		expect(decades.rows.find((d) => d.decade === "1970s")?.song_count).toBe(1);
		expect(decades.rows.find((d) => d.decade === "(unknown)")?.song_count).toBe(
			2,
		);

		const summary = libraryIndexSqlite.artistSummary("Sentinel");
		expect(summary?.earliest_release).toBe("1975");
		expect(summary?.latest_release).toBe("1975");
	});

	it("recentlyAddedByArtist collapses rows by the album_artist fallback key", () => {
		// Three songs all roll up under "Various Artists", but via different
		// underlying column combinations. Before the GROUP BY fix this produced
		// duplicate rows; now they collapse.
		const songs: Song[] = [
			makeSong({
				path: "v/1.flac",
				artist: "Track Artist A",
				album_artist: "Various Artists",
				addedAt: new Date("2026-04-01T00:00:00Z"),
			}),
			makeSong({
				path: "v/2.flac",
				artist: "Track Artist B",
				album_artist: "Various Artists",
				addedAt: new Date("2026-04-02T00:00:00Z"),
			}),
			makeSong({
				path: "v/3.flac",
				artist: "Various Artists",
				album_artist: "",
				addedAt: new Date("2026-04-03T00:00:00Z"),
			}),
		];
		libraryIndexSqlite.refreshIfNeeded(songs);

		const result = libraryIndexSqlite.recentlyAddedByArtist({ limit: 10 });
		const variousRows = result.rows.filter(
			(r) => r.artist === "Various Artists",
		);
		expect(variousRows).toHaveLength(1);
		expect(variousRows[0].song_count).toBe(3);
		expect(result.distinct_values_seen).toBe(1);
	});

	it("reports distinct_values_seen separately from rows when LIMIT truncates", () => {
		const songs: Song[] = Array.from({ length: 25 }, (_, i) =>
			makeSong({ path: `t/${i}.flac`, artist: `Artist ${i}`, duration: 60 }),
		);
		libraryIndexSqlite.refreshIfNeeded(songs);

		const top = libraryIndexSqlite.topByTag("artist", "count", 10);
		expect(top.rows).toHaveLength(10);
		expect(top.distinct_values_seen).toBe(25);

		const breakdown = libraryIndexSqlite.breakdown("artist", 5);
		expect(breakdown.rows).toHaveLength(5);
		expect(breakdown.distinct_values_seen).toBe(25);
	});

	it("findArtistCandidates falls back to the longest token when direct substring misses", () => {
		const songs: Song[] = [
			makeSong({ path: "f/1.flac", artist: "Above & Beyond" }),
			makeSong({ path: "f/2.flac", artist: "Aphex Twin" }),
		];
		libraryIndexSqlite.refreshIfNeeded(songs);

		// Direct substring hit.
		expect(libraryIndexSqlite.findArtistCandidates("Aphex", 10)).toContain(
			"Aphex Twin",
		);
		// HTML-escaped name no longer matches by substring; the longest token
		// ("Above" or "Beyond") rescues it.
		const escaped = libraryIndexSqlite.findArtistCandidates(
			"Above &amp; Beyond",
			10,
		);
		expect(escaped).toContain("Above & Beyond");
		// No useful tokens → empty result.
		expect(libraryIndexSqlite.findArtistCandidates("??", 10)).toEqual([]);
	});

	it("row_limit truncates oversize result sets", () => {
		const songs = Array.from({ length: 50 }, (_, i) =>
			makeSong({ path: `p/${i}.flac`, artist: `Artist ${i}` }),
		);
		libraryIndexSqlite.refreshIfNeeded(songs);
		const result = libraryIndexSqlite.querySql(
			"SELECT path FROM songs",
			[],
			10,
		);
		expect(result.row_count).toBe(10);
		expect(result.truncated).toBe(true);
	});

	it("binds boolean params as 1 and 0", () => {
		const result = libraryIndexSqlite.querySql(
			"SELECT ? AS t, ? AS f",
			[true, false],
			10,
		);
		expect(result.rows).toEqual([[1, 0]]);
	});

	it("keeps both values when result columns share a name", () => {
		const result = libraryIndexSqlite.querySql("SELECT 1 AS x, 2 AS x", [], 10);
		expect(result.columns).toEqual(["x", "x"]);
		expect(result.rows).toEqual([[1, 2]]);
	});

	it("still returns rows for EXPLAIN statements", () => {
		const result = libraryIndexSqlite.querySql(
			"EXPLAIN QUERY PLAN SELECT path FROM songs",
			[],
			10,
		);
		expect(result.columns.length).toBeGreaterThan(0);
		expect(result.row_count).toBeGreaterThan(0);
	});

	it("treats a cloned outer array with identical Song references as unchanged", () => {
		const s1 = makeSong({ path: "ref/1.flac", artist: "A" });
		const s2 = makeSong({ path: "ref/2.flac", artist: "B" });
		const idx = new LibraryIndexSqlite();
		try {
			expect(idx.refreshIfNeeded([s1, s2])).toBe(true);
			expect(idx.refreshIfNeeded([s1, s2])).toBe(false);
			expect(
				idx.refreshIfNeeded([
					s1,
					makeSong({ path: "ref/2.flac", artist: "B" }),
				]),
			).toBe(true);
		} finally {
			idx.close();
		}
	});

	it("rebuilds when a WeakRef has been cleared and streams transaction inserts atomically", () => {
		const s1 = makeSong({ path: "weak/1.flac", artist: "Alpha" });
		const s2 = makeSong({ path: "weak/2.flac", artist: "Beta" });
		const idx = new LibraryIndexSqlite();
		const derefSpy = vi.spyOn(WeakRef.prototype, "deref");
		try {
			expect(idx.refreshIfNeeded([s1, s2])).toBe(true);
			expect(idx.stats().song_count).toBe(2);

			// Simulate a cleared WeakRef (e.g. after GC collected an old Song)
			derefSpy.mockReturnValueOnce(undefined);
			expect(idx.refreshIfNeeded([s1, s2])).toBe(true);
			expect(idx.refreshIfNeeded([s1, s2])).toBe(false);

			// Duplicate primary key mid-transaction rolls back without wiping prior rows
			const dup = makeSong({ path: "weak/1.flac", artist: "Dup" });
			expect(() => idx.refreshIfNeeded([s1, dup])).toThrow();
			expect(idx.stats().song_count).toBe(2);
			const rows = idx.querySql("SELECT path FROM songs ORDER BY path", [], 10);
			expect(rows.rows).toEqual([["weak/1.flac"], ["weak/2.flac"]]);
		} finally {
			derefSpy.mockRestore();
			idx.close();
		}
	});

	it("excludes empty tag values from breakdown consistently with topByTag", () => {
		const songs: Song[] = [
			makeSong({ path: "e/1.flac", artist: "A", genre: "Jazz" }),
			makeSong({ path: "e/2.flac", artist: "B", genre: "" }),
			makeSong({ path: "e/3.flac", artist: "C" }),
		];
		const idx = new LibraryIndexSqlite();
		try {
			idx.refreshIfNeeded(songs);
			const genreBreakdown = idx.breakdown("genre");
			expect(genreBreakdown.rows).toHaveLength(1);
			expect(genreBreakdown.rows[0].value).toBe("Jazz");
			expect(genreBreakdown.distinct_values_seen).toBe(1);

			const albumBreakdown = idx.breakdown("album");
			expect(albumBreakdown.rows).toEqual([]);
			expect(albumBreakdown.distinct_values_seen).toBe(0);
		} finally {
			idx.close();
		}
	});

	it("bounds runaway SQL queries by rejecting recursive CTEs and capping rowLimit", () => {
		const songs = Array.from({ length: 101 }, (_, i) =>
			makeSong({ path: `cap/${i}.flac`, artist: `Artist ${i}` }),
		);
		const idx = new LibraryIndexSqlite();
		try {
			idx.refreshIfNeeded(songs);

			// SQLite EXPLAIN QUERY PLAN reports RECURSIVE STEP for all recursive
			// CTE forms, including implicit recursion and FROM (c) / FROM 'c'.
			expect(() =>
				idx.querySql(
					"WITH RECURSIVE r(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM r) SELECT COUNT(*) FROM r",
					[],
					10,
				),
			).toThrow();
			expect(() =>
				idx.querySql(
					"WITH c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT COUNT(*) FROM c",
					[],
					10,
				),
			).toThrow();
			expect(() =>
				idx.querySql(
					"WITH c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM (c)) SELECT COUNT(*) FROM c",
					[],
					10,
				),
			).toThrow();
			expect(() =>
				idx.querySql(
					"WITH c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM 'c') SELECT COUNT(*) FROM c",
					[],
					10,
				),
			).toThrow();
			expect(() =>
				idx.querySql(
					"SELECT * FROM (WITH c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM (c)) SELECT * FROM c)",
					[],
					10,
				),
			).toThrow();
			expect(() =>
				idx.querySql(
					"WITH c(x) AS (SELECT ? UNION ALL SELECT x + 1 FROM c) SELECT * FROM c",
					[1],
					10,
				),
			).toThrow();
			expect(() => idx.querySql("EXPLAIN DELETE FROM songs", [], 10)).toThrow();
			expect(() =>
				idx.querySql("EXPLAIN PRAGMA query_only = OFF", [], 10),
			).toThrow();

			const nonRecursive = idx.querySql(
				"WITH t AS (SELECT DISTINCT artist FROM songs) SELECT COUNT(*) AS n FROM t",
				[],
				10,
			);
			expect(nonRecursive.rows).toEqual([[101]]);

			const capped = idx.querySql(
				"SELECT a.path FROM songs a, songs b",
				[],
				100_000,
			);
			expect(capped.row_count).toBe(10_000);
			expect(capped.truncated).toBe(true);
		} finally {
			idx.close();
		}
	});

	it("stores track and disc columns and documents them in describe()", () => {
		const idx = new LibraryIndexSqlite();
		try {
			expect(idx.describe().sql_schema).toContain("track INTEGER");
			expect(idx.describe().sql_schema).toContain("disc INTEGER");

			idx.refreshIfNeeded([
				makeSong({ path: "album/02.flac", track: "02/10", disc: "1" }),
				makeSong({ path: "album/01.flac", track: "1", disc: "1/2" }),
				makeSong({ path: "album/other.flac", track: "bonus" }),
			]);

			const result = idx.querySql(
				"SELECT path, disc, track FROM songs ORDER BY disc IS NULL, disc, track",
				[],
				10,
			);
			expect(result.rows).toEqual([
				["album/01.flac", 1, 1],
				["album/02.flac", 1, 2],
				["album/other.flac", null, null],
			]);
		} finally {
			idx.close();
		}
	});
});
