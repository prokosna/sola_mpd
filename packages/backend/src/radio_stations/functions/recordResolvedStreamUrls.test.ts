import { create } from "@bufbuild/protobuf";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import { recordResolvedStreamUrls } from "./recordResolvedStreamUrls.js";

const url = "http://example.com/a.pls";
const current = create(RadioStationsSchema, {
	schemaVersion: 1,
	stations: [
		{ id: "a", url, resolvedStreamUrls: ["http://m1/", "http://m2/"] },
		{ id: "b", url: "http://example.com/b" },
	],
});

describe("recordResolvedStreamUrls", () => {
	it("stores the merged list on that station only", () => {
		const result = recordResolvedStreamUrls(current, "a", url, ["http://m3/"]);

		expect(result).toMatchObject({
			schemaVersion: 1,
			stations: [
				{ resolvedStreamUrls: ["http://m3/", "http://m1/", "http://m2/"] },
				{ resolvedStreamUrls: [] },
			],
		});
		expect(current.stations[0].resolvedStreamUrls).toHaveLength(2);
	});

	it.each([
		["the station is gone", "x", url, ["http://m3/"]],
		["its URL was edited meanwhile", "a", "http://old/a.pls", ["http://m3/"]],
		["only the order differs", "a", url, ["http://m2/", "http://m1/"]],
		["nothing is new", "a", url, ["http://m2/"]],
	])("is unchanged when %s", (_, id, registeredUrl, resolved) => {
		expect(recordResolvedStreamUrls(current, id, registeredUrl, resolved)).toBe(
			"unchanged",
		);
	});
});
