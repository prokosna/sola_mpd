import { create } from "@bufbuild/protobuf";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import {
	addRadioStation,
	moveRadioStation,
	type RadioStationsChange,
	removeRadioStation,
	updateRadioStation,
} from "./radioStationsOperations.js";

const current = create(RadioStationsSchema, {
	schemaVersion: 1,
	stations: ["a", "b", "c"].map((id) => ({
		id,
		name: id.toUpperCase(),
		url: `http://example.com/${id}`,
	})),
});

const ids = (change: RadioStationsChange) =>
	change.ok ? change.value.stations.map((station) => station.id) : undefined;

const input = { name: "  New  ", url: " HTTP://Example.com:80/New " };

describe("addRadioStation", () => {
	it("appends a station with a trimmed name and normalized URL", () => {
		const change = addRadioStation(current, "d", input);

		expect(ids(change)).toEqual(["a", "b", "c", "d"]);
		expect(change.ok && change.value.stations[3]).toMatchObject({
			name: "New",
			url: "http://example.com/New",
		});
		expect(change.ok && change.value.schemaVersion).toBe(1);
		expect(current.stations).toHaveLength(3);
	});

	it("rejects a duplicate URL even when the new id collides", () => {
		const change = addRadioStation(current, "a", {
			name: "Dup",
			url: current.stations[0].url,
		});

		expect(change.ok).toBe(false);
	});

	it("rejects an invalid input", () => {
		expect(
			addRadioStation(current, "d", { name: "", url: current.stations[0].url }),
		).toEqual({
			ok: false,
			message: 'Name is required. URL is already registered as "A".',
		});
	});
});

describe("updateRadioStation", () => {
	it("replaces the station in place", () => {
		const change = updateRadioStation(current, "b", input);

		expect(ids(change)).toEqual(["a", "b", "c"]);
		expect(change.ok && change.value.stations[1].name).toBe("New");
		expect(current.stations[1].name).toBe("B");
	});

	it("allows keeping its own URL", () => {
		const change = updateRadioStation(current, "b", {
			name: "Renamed",
			url: current.stations[1].url,
		});

		expect(change.ok).toBe(true);
	});

	it.each([
		["keeps", "a rename", "http://example.com/a.pls", ["http://m/"]],
		[
			"keeps",
			"a URL differing only by normalization",
			" HTTP://Example.com:80/a.pls ",
			["http://m/"],
		],
		["clears", "a new URL", "http://example.com/b.pls", []],
	])("%s the resolved URLs on %s", (_, __, url, expected) => {
		const stored = create(RadioStationsSchema, {
			stations: [
				{
					id: "a",
					url: "http://example.com/a.pls",
					resolvedStreamUrls: ["http://m/"],
				},
			],
		});

		const change = updateRadioStation(stored, "a", { name: "R", url });

		expect(change.ok && change.value.stations[0].resolvedStreamUrls).toEqual(
			expected,
		);
	});

	it("rejects another station's URL", () => {
		const change = updateRadioStation(current, "b", {
			name: "B",
			url: current.stations[0].url,
		});

		expect(change.ok).toBe(false);
	});

	it("rejects an unknown id", () => {
		expect(updateRadioStation(current, "x", input)).toEqual({
			ok: false,
			message: "Radio station not found: x",
		});
	});
});

describe("removeRadioStation", () => {
	it("removes the station", () => {
		expect(ids(removeRadioStation(current, "b"))).toEqual(["a", "c"]);
	});

	it("rejects an unknown id", () => {
		expect(removeRadioStation(current, "x").ok).toBe(false);
	});
});

describe("moveRadioStation", () => {
	it.each([
		["a", 0, ["a", "b", "c"]],
		["a", 1, ["b", "a", "c"]],
		["a", 2, ["b", "c", "a"]],
		["c", 0, ["c", "a", "b"]],
		["a", 99, ["b", "c", "a"]],
	])("moves %s to index %i", (id, toIndex, expected) => {
		expect(ids(moveRadioStation(current, id, toIndex))).toEqual(expected);
	});

	it("rejects an unknown id", () => {
		expect(moveRadioStation(current, "x", 0).ok).toBe(false);
	});
});
