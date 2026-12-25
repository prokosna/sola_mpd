import { create, type MessageInitShape } from "@bufbuild/protobuf";
import {
	type RadioStationSchema,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import { MAX_RESOLVED_STREAM_URLS } from "../const/resolvedStreamUrls.js";
import { sanitizeRadioStations } from "./sanitizeRadioStations.js";

const station = (
	init: MessageInitShape<typeof RadioStationSchema> = {},
): MessageInitShape<typeof RadioStationSchema> => ({
	id: "a",
	name: "Station A",
	url: "http://a.example/stream",
	...init,
});

const sanitize = (...stations: MessageInitShape<typeof RadioStationSchema>[]) =>
	sanitizeRadioStations(
		create(RadioStationsSchema, { schemaVersion: 1, stations }),
	);

describe("sanitizeRadioStations", () => {
	it("keeps valid rows in order along with the schema version", () => {
		const stored = create(RadioStationsSchema, {
			schemaVersion: 1,
			stations: [
				station({ id: "b", url: "https://b.example/stream" }),
				station({
					resolvedStreamUrls: ["http://mirror.example/stream"],
				}),
			],
		});

		expect(sanitizeRadioStations(stored)).toEqual({
			document: stored,
			problems: [],
		});
	});

	it.each([
		["a non-http URL", { url: "file:///etc/passwd" }, "URL must be"],
		["an unparsable URL", { url: "not a url" }, "URL must be"],
		["an empty name", { name: "  " }, "Name is required."],
		["a too long name", { name: "n".repeat(201) }, "at most 200"],
		["an empty id", { id: "" }, "ID is required."],
	])("drops a row with %s and keeps the others", (_, init, reason) => {
		const { document, problems } = sanitize(
			station({ id: "bad", url: "http://bad.example/", ...init }),
			station(),
		);

		expect(document.stations.map((kept) => kept.id)).toEqual(["a"]);
		expect(problems).toEqual([expect.stringContaining(reason)]);
	});

	it("keeps the first of rows sharing an id", () => {
		const { document, problems } = sanitize(
			station(),
			station({ name: "Second", url: "http://second.example/" }),
		);

		expect(document.stations.map((kept) => kept.name)).toEqual(["Station A"]);
		expect(problems).toEqual([
			expect.stringMatching(/"Second" \(id "a"\): ID is already used/),
		]);
	});

	it("keeps the first of rows sharing a normalized URL", () => {
		const { document, problems } = sanitize(
			station(),
			station({ id: "b", url: "HTTP://A.example/stream" }),
		);

		expect(document.stations.map((kept) => kept.id)).toEqual(["a"]);
		expect(problems).toEqual([
			expect.stringContaining('already registered as "Station A"'),
		]);
	});

	it("does not let a dropped row claim its id or URL", () => {
		const { document } = sanitize(
			station({ name: "" }),
			station({ name: "Valid" }),
		);

		expect(document.stations.map((kept) => kept.name)).toEqual(["Valid"]);
	});

	it("normalizes a kept row the way the write path stores it", () => {
		const { document } = sanitize(
			station({ name: " Padded ", url: " http://a.example/str\neam " }),
		);

		expect(document.stations[0]).toMatchObject({
			name: "Padded",
			url: "http://a.example/stream",
		});
	});

	it("removes invalid resolved URLs without dropping the row", () => {
		const { document, problems } = sanitize(
			station({
				resolvedStreamUrls: [
					"file:///etc/passwd",
					"http://mirror.example/list.m3u",
					`http://mirror.example/${"x".repeat(2048)}`,
					"http://mirror.example/stream",
					"http://mirror.example/stream",
				],
			}),
		);

		expect(document.stations[0]?.resolvedStreamUrls).toEqual([
			"http://mirror.example/stream",
		]);
		expect(problems).toEqual([]);
	});

	it("bounds the number of resolved URLs", () => {
		const { document } = sanitize(
			station({
				resolvedStreamUrls: Array.from(
					{ length: MAX_RESOLVED_STREAM_URLS + 1 },
					(_, index) => `http://mirror.example/${index}`,
				),
			}),
		);

		expect(document.stations[0]?.resolvedStreamUrls).toHaveLength(
			MAX_RESOLVED_STREAM_URLS,
		);
	});

	it("never describes a dropped row with URL credentials", () => {
		const { problems } = sanitize(
			station({ name: "ftp://user:secret@a.example/", url: "ftp://a" }),
			station({ url: "ftp://user:secret@a.example/" }),
		);

		expect(problems).toHaveLength(2);
		expect(problems.join()).not.toContain("secret");
	});

	it.each([
		["a space", "my secret"],
		["a quote", 'my"secret'],
	])("masks a password containing %s", (_, password) => {
		const url = `http://user:${password}@a.example/`;

		const { problems } = sanitize(
			station({ name: url }),
			station({ id: url, name: url, url: "http://a.example/stream" }),
		);

		// The second line also quotes the first station's name in its error.
		expect(problems).toEqual([expect.stringContaining("//***@a.example/")]);
		expect(problems.join()).not.toContain("secret");
	});
});
