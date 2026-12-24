import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";

import { RadioStationSchema } from "../models/radio_station_pb.js";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "../models/song_pb.js";

import { formatStreamLines, getStreamDisplayName, isStreamUri } from "./stream";

const path = "https://example.com/live";

function stringValue(value: string) {
	return create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value }),
		},
	});
}

function createStream(name: string, title: string) {
	return create(SongSchema, {
		path,
		metadata: {
			[Song_MetadataTag.NAME]: stringValue(name),
			[Song_MetadataTag.TITLE]: stringValue(title),
		},
	});
}

describe("isStreamUri", () => {
	it.each([
		"http://example.com/live",
		"https://example.com/live",
		"HTTPS://EXAMPLE.COM",
		"mms://example.com",
		"rtsp+tcp://example.com",
	])("treats %s as a remote URI", (path) => {
		expect(isStreamUri(path)).toBe(true);
	});

	it.each([
		"",
		"music/track.flac",
		"file:///music/track.flac",
		"FILE:///x.flac",
		"/music/track.flac",
		"Artist/http://example.flac",
		"1http://example.com",
		"http:/example.com",
		"Vol: 1/track.flac",
	])("treats %j as not a stream", (path) => {
		expect(isStreamUri(path)).toBe(false);
	});
});

const stations = [create(RadioStationSchema, { url: path, name: "Saved" })];

describe("getStreamDisplayName", () => {
	it("prefers the registered station name", () => {
		expect(getStreamDisplayName(createStream("Station", ""), stations)).toBe(
			"Saved",
		);
	});

	it("returns the name", () => {
		expect(getStreamDisplayName(createStream("Station", ""))).toBe("Station");
	});

	it("falls back to the path when the name is empty or absent", () => {
		expect(getStreamDisplayName(createStream("", ""))).toBe(path);
		expect(getStreamDisplayName(create(SongSchema, { path }))).toBe(path);
	});
});

describe("formatStreamLines", () => {
	it("uses the registered station name", () => {
		expect(
			formatStreamLines(createStream("Station", "Now Playing"), stations),
		).toEqual({ primary: "Now Playing", secondary: "Saved" });
	});

	it.each([
		["Name and Title", "Station", "Now Playing", "Now Playing", "Station"],
		["Name only", "Station", "", "Station", ""],
		["Title equal to Name", "Station", "Station", "Station", ""],
		["Title only", "", "Now Playing", "Now Playing", path],
		["neither", "", "", path, ""],
	])("formats a stream with %s", (_, name, title, primary, secondary) => {
		expect(formatStreamLines(createStream(name, title))).toEqual({
			primary,
			secondary,
		});
	});
});
