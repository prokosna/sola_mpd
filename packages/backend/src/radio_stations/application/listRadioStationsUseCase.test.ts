import { create } from "@bufbuild/protobuf";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";
import { listRadioStationsUseCase } from "./listRadioStationsUseCase.js";

const stored = create(RadioStationsSchema, {
	stations: [
		{ id: "a", name: "A", url: "http://example.com/a" },
		{ id: "b", name: "B", url: "http://example.com/b" },
	],
});

describe("listRadioStationsUseCase", () => {
	it("returns the stored stations", () => {
		expect(
			listRadioStationsUseCase({ get: () => stored, update: vi.fn() }),
		).toBe(stored);
	});
});
