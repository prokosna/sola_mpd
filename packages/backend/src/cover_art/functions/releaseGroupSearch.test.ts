import { describe, expect, it } from "vitest";
import type { ReleaseGroupSearchResult } from "../types/coverArt.js";
import {
	buildReleaseGroupQuery,
	isSearchableAlbum,
	parseReleaseGroupSearch,
	selectReleaseGroupIds,
	stripEditionNote,
} from "./releaseGroupSearch.js";

const result = (
	id: string,
	title: string,
	artist: string,
	extra: Partial<ReleaseGroupSearchResult> = {},
): ReleaseGroupSearchResult => ({
	id,
	title,
	primaryType: "Album",
	secondaryTypes: [],
	creditPhrase: artist,
	creditNames: [artist],
	...extra,
});

describe("stripEditionNote", () => {
	it.each([
		"X (Disc 2)",
		"X [CD1]",
		"X (Deluxe)",
		"X (Deluxe Edition)",
		"X (Expanded Edition)",
		"X (Remaster)",
		"X (Remastered 2011)",
		"X (2011 Remaster)",
		"X (Bonus Track)",
		"X (Bonus Tracks Version)",
		"X\uff08Deluxe\uff09",
	])("strips the note of %j", (title) => {
		expect(stripEditionNote(title)).toBe("X");
	});

	it("strips only one note", () => {
		expect(stripEditionNote("X (Deluxe) (Disc 1)")).toBe("X (Deluxe)");
	});

	it.each(["X", "X (Live)", "X (Acoustic)", "X (Deluxe) II", "(Deluxe)"])(
		"keeps %j",
		(title) => {
			expect(stripEditionNote(title)).toBeUndefined();
		},
	);
});

describe("isSearchableAlbum", () => {
	it.each(["Various Artists", "various", "VA", "V.A.", "\uff36\uff21"])(
		"rejects %j",
		(artist) => {
			expect(isSearchableAlbum({ album: "x", artists: [artist] })).toBe(false);
		},
	);

	it("needs an album and an artist", () => {
		expect(isSearchableAlbum({ album: "", artists: ["a"] })).toBe(false);
		expect(isSearchableAlbum({ album: "x", artists: [] })).toBe(false);
		expect(isSearchableAlbum({ album: "x", artists: ["a"] })).toBe(true);
	});
});

describe("buildReleaseGroupQuery", () => {
	it.each([
		["AC/DC", "AC\\/DC"],
		['"Heroes"', '\\"Heroes\\"'],
		["a\\b", "a\\\\b"],
		[
			"+-&&||!(){}[]^~*?:",
			"\\+\\-\\&\\&\\|\\|\\!\\(\\)\\{\\}\\[\\]\\^\\~\\*\\?\\:",
		],
	])("escapes %j", (value, escaped) => {
		expect(buildReleaseGroupQuery({ album: value, artists: [value] })).toBe(
			`releasegroup:"${escaped}" AND artist:"${escaped}"`,
		);
	});

	it("searches without the edition note and for every artist", () => {
		expect(
			buildReleaseGroupQuery({ album: "X (Deluxe)", artists: ["a", "b"] }),
		).toBe('releasegroup:"X" AND artist:"a" AND artist:"b"');
	});
});

describe("parseReleaseGroupSearch", () => {
	const id = "0000000a-1111-2222-3333-444444444444";

	it("reads the groups and joins the credit", () => {
		expect(
			parseReleaseGroupSearch({
				"release-groups": [
					{
						id,
						title: "T",
						"primary-type": "Album",
						"artist-credit": [{ name: "A", joinphrase: " & " }, { name: "B" }],
					},
				],
			}),
		).toEqual([
			{
				id,
				title: "T",
				primaryType: "Album",
				secondaryTypes: [],
				creditPhrase: "A & B",
				creditNames: ["A", "B"],
			},
		]);
	});

	it.each([
		null,
		{ id: "x", title: "T", "artist-credit": [{ name: "A" }] },
		{ id, "artist-credit": [{ name: "A" }] },
		{ id, title: "T" },
		{ id, title: "T", "artist-credit": [] },
		{ id, title: "T", "artist-credit": [{}] },
	])("skips the malformed group %j", (group) => {
		expect(parseReleaseGroupSearch({ "release-groups": [group] })).toEqual([]);
	});

	it.each([undefined, null, "text", [], {}, { "release-groups": 1 }])(
		"returns undefined for %j",
		(body) => {
			expect(parseReleaseGroupSearch(body)).toBeUndefined();
		},
	);
});

describe("selectReleaseGroupIds", () => {
	const select = (
		results: ReleaseGroupSearchResult[],
		album: string,
		artists = ["A"],
	) => selectReleaseGroupIds(results, { album, artists });

	it("needs the title and the artist to match", () => {
		expect(
			select(
				[
					result("1", "Blue", "B"),
					result("2", "Blue Two", "A"),
					result("3", "Blue", "A"),
				],
				"blue",
			),
		).toEqual(["3"]);
	});

	it.each([
		["typographic quotes", "Don\u2019t \u201cGo\u201d", 'Don\'t "Go"'],
		["dashes and ellipsis", "A \u2014 B\u2026", "a - b..."],
		["wave dashes", "A\u301cB", "A\uff5eB"],
		["width and spacing", "\uff21\uff22\u3000C", "ab c"],
		["composed marks", "\u30ab\u3099", "\u30ac"],
	])("folds %s", (_label, title, album) => {
		expect(select([result("1", title, "A")], album)).toEqual(["1"]);
	});

	it.each([
		["\u30ac", "\u30ab"],
		["caf\u00e9", "cafe"],
	])("keeps the marks of %j", (title, album) => {
		expect(select([result("1", title, "A")], album)).toEqual([]);
	});

	const duet = result("1", "T", "A", {
		creditPhrase: "A feat. B",
		creditNames: ["A", "B"],
	});

	it.each([
		["the full credit", ["a feat. b"]],
		["all credited names", ["B", "A"]],
	])("matches an artist by %s", (_label, artists) => {
		expect(select([duet], "T", artists)).toEqual(["1"]);
	});

	it.each([
		["one of two credited names", ["A"]],
		["an extra name", ["A", "B", "C"]],
	])("does not match %s", (_label, artists) => {
		expect(select([duet], "T", artists)).toEqual([]);
	});

	it("does not match two tagged artists to a group of one of them", () => {
		expect(select([result("1", "T", "A")], "T", ["A", "B"])).toEqual([]);
	});

	it("matches one tagged name to a credit of two", () => {
		const credited = result("1", "T", "A", {
			creditPhrase: "A & B",
			creditNames: ["A", "B"],
		});

		expect(select([credited], "T", ["A & B"])).toEqual(["1"]);
	});

	it("prefers an exact title over a stripped one", () => {
		const results = [result("1", "X", "A"), result("2", "X (Deluxe)", "A")];

		expect(select(results, "X (Deluxe)")).toEqual(["2"]);
		expect(select(results, "X (Remastered)")).toEqual(["1"]);
		expect(select(results, "X (Live)")).toEqual([]);
	});

	it("puts plain albums first and keeps three", () => {
		expect(
			select(
				[
					result("single", "T", "A", { primaryType: "Single" }),
					result("live", "T", "A", { secondaryTypes: ["Live"] }),
					result("album", "T", "A"),
					result("other", "T", "A", { primaryType: undefined }),
				],
				"T",
			),
		).toEqual(["album", "single", "live"]);
	});
});
