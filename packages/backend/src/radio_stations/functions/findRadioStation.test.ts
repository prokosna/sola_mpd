import { create } from "@bufbuild/protobuf";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import { findRadioStation } from "./findRadioStation.js";

const current = create(RadioStationsSchema, {
	stations: [{ id: "a" }, { id: "b" }],
});

describe("findRadioStation", () => {
	it("returns the station with the id", () => {
		expect(findRadioStation(current, "b")).toBe(current.stations[1]);
	});

	it("returns undefined for an unknown id", () => {
		expect(findRadioStation(current, "x")).toBeUndefined();
	});
});
