import { create, fromJson } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";

import {
	RadioStationSchema,
	RadioStationsSchema,
} from "../models/radio_station_pb.js";

import {
	findRadioStationByUrl,
	findRadioStationForUri,
	isPlaylistUrl,
	normalizeStreamUrl,
	validateRadioStationInput,
} from "./radioStation";

const station = create(RadioStationSchema, {
	id: "a",
	name: "Station A",
	url: "http://example.com/Live",
});

describe("normalizeStreamUrl", () => {
	it.each([
		["  http://example.com/live  ", "http://example.com/live"],
		["HTTP://EXAMPLE.COM/Live?Q=A#Frag", "http://example.com/Live?Q=A#Frag"],
		["http://example.com:80/live", "http://example.com/live"],
		["https://example.com:443/live", "https://example.com/live"],
		["http://example.com:8000/live", "http://example.com:8000/live"],
		["https://example.com", "https://example.com/"],
	])("normalizes %j", (input, expected) => {
		expect(normalizeStreamUrl(input)).toBe(expected);
	});

	it.each([
		"",
		"example.com/live",
		"music/track.flac",
		"mms://example.com/live",
		"file:///music/track.flac",
		"javascript:alert(1)",
		"http://",
	])("rejects %j", (input) => {
		expect(normalizeStreamUrl(input)).toBeUndefined();
	});

	it("keeps http and https apart", () => {
		expect(normalizeStreamUrl("http://example.com/")).not.toBe(
			normalizeStreamUrl("https://example.com/"),
		);
	});
});

describe("findRadioStationForUri", () => {
	it("matches by normalized URL", () => {
		expect(
			findRadioStationForUri("HTTP://Example.com:80/Live", [station]),
		).toBe(station);
	});

	it.each([
		"http://example.com/live",
		"https://example.com/Live",
		"music/track.flac",
	])("does not match %s", (uri) => {
		expect(findRadioStationForUri(uri, [station])).toBeUndefined();
	});
});

describe("findRadioStationForUri with resolved URLs", () => {
	const playlist = create(RadioStationSchema, {
		id: "p",
		url: "http://example.com/a.pls",
		resolvedStreamUrls: ["HTTP://Mirror.example.com:80/live"],
	});
	const mirror = "http://mirror.example.com/live";

	it("matches a resolved URL", () => {
		expect(findRadioStationForUri(mirror, [station, playlist])).toBe(playlist);
	});

	it("prefers a station registered with that URL", () => {
		const direct = create(RadioStationSchema, { id: "d", url: mirror });

		expect(findRadioStationForUri(mirror, [playlist, direct])).toBe(direct);
	});

	it("is not matched by URL lookup, which sees registered URLs only", () => {
		expect(findRadioStationByUrl(mirror, [playlist])).toBeUndefined();
		expect(findRadioStationByUrl(playlist.url, [playlist])).toBe(playlist);
		expect(findRadioStationByUrl("not a url", [playlist])).toBeUndefined();
	});

	it("does not block registering a mirror directly", () => {
		expect(
			validateRadioStationInput({ name: "M", url: mirror }, [playlist]),
		).toEqual([]);
	});

	it("loads a document saved without the field", () => {
		const loaded = fromJson(RadioStationsSchema, {
			stations: [{ id: "a", url: station.url }],
		});

		expect(loaded.stations[0].resolvedStreamUrls).toEqual([]);
	});
});

describe("validateRadioStationInput", () => {
	const valid = { name: "New", url: "http://example.com/new" };

	it("accepts a valid input", () => {
		expect(validateRadioStationInput(valid, [station])).toEqual([]);
	});

	it("requires a name", () => {
		expect(validateRadioStationInput({ ...valid, name: "  " }, [])).toEqual([
			"Name is required.",
		]);
	});

	it("limits the trimmed name to 200 characters", () => {
		const name = "a".repeat(200);
		expect(
			validateRadioStationInput({ ...valid, name: ` ${name} ` }, []),
		).toEqual([]);
		expect(
			validateRadioStationInput({ ...valid, name: `${name}a` }, []),
		).toHaveLength(1);
	});

	it("reports every problem at once", () => {
		expect(validateRadioStationInput({ name: "", url: "x" }, [])).toHaveLength(
			2,
		);
	});

	it("rejects the URL of another station", () => {
		const input = { ...valid, url: "HTTP://EXAMPLE.COM/Live" };
		expect(validateRadioStationInput(input, [station])).toEqual([
			'URL is already registered as "Station A".',
		]);
	});

	it("lets the edited station keep its URL", () => {
		const input = { ...valid, url: station.url };
		expect(validateRadioStationInput(input, [station], "a")).toEqual([]);
	});
});

describe("isPlaylistUrl", () => {
	it.each([
		"http://example.com/station.pls",
		"http://example.com/station.M3U",
		"https://example.com/a/station.xspf?token=1",
		"http://example.com/station.asx#top",
	])("accepts %j", (url) => {
		expect(isPlaylistUrl(url)).toBe(true);
	});

	it.each([
		"http://example.com/live",
		"http://example.com/live.m3u8",
		"http://example.com/play?file=station.pls",
		"http://example.pls",
		"not a url.pls",
	])("rejects %j", (url) => {
		expect(isPlaylistUrl(url)).toBe(false);
	});
});
