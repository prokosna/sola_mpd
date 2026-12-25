import { create } from "@bufbuild/protobuf";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it } from "vitest";

import { radioStationToOutput } from "./radioStationToOutput.js";

describe("radioStationToOutput", () => {
	it("keeps id, name and url and omits the resolved stream URLs", () => {
		const station = create(RadioStationSchema, {
			id: "1",
			name: "Jazz",
			url: "http://example.com/a.pls",
			resolvedStreamUrls: ["http://m.example.com/"],
		});

		expect(radioStationToOutput(station)).toStrictEqual({
			id: "1",
			name: "Jazz",
			url: "http://example.com/a.pls",
		});
	});
});
