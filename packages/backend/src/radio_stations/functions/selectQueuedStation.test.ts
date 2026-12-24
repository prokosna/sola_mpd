import { create } from "@bufbuild/protobuf";
import {
	RadioStationSchema,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import { selectQueuedStation } from "./selectQueuedStation.js";

const queued = create(RadioStationSchema, {
	id: "a",
	name: "Old",
	url: "http://example.com/a.pls",
});

describe("selectQueuedStation", () => {
	it("returns the stored station while it keeps the URL", () => {
		const current = create(RadioStationsSchema, {
			stations: [{ id: "a", name: "New", url: "HTTP://Example.com:80/a.pls" }],
		});

		expect(selectQueuedStation(current, queued)).toBe(current.stations[0]);
	});

	it.each([
		["re-pointed", [{ id: "a", url: "http://example.com/b.pls" }]],
		["removed", []],
	])("returns the queued station once it is %s", (_, stations) => {
		const current = create(RadioStationsSchema, { stations });

		expect(selectQueuedStation(current, queued)).toBe(queued);
	});
});
