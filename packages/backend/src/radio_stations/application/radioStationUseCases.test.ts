import { create } from "@bufbuild/protobuf";
import {
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import { addRadioStationUseCase } from "./addRadioStationUseCase.js";
import { listRadioStationsUseCase } from "./listRadioStationsUseCase.js";
import { moveRadioStationUseCase } from "./moveRadioStationUseCase.js";
import { removeRadioStationUseCase } from "./removeRadioStationUseCase.js";
import { updateRadioStationUseCase } from "./updateRadioStationUseCase.js";

const stored = create(RadioStationsSchema, {
	stations: [
		{ id: "a", name: "A", url: "http://example.com/a" },
		{ id: "b", name: "B", url: "http://example.com/b" },
	],
});

const input = { name: "C", url: "http://example.com/c" };

describe("radio station use cases", () => {
	let value: RadioStations;
	const update = vi.fn((next: RadioStations) => {
		value = next;
	});
	const repository: ConfigRepository<RadioStations> = {
		get: () => value,
		update,
	};
	const idGenerator = { generate: () => "new-id" };

	const storedIds = () => value.stations.map((station) => station.id);

	beforeEach(() => {
		value = stored;
		update.mockClear();
	});

	it("lists the stored stations", () => {
		expect(listRadioStationsUseCase(repository)).toBe(stored);
	});

	it("adds a station with a generated id", () => {
		const change = addRadioStationUseCase(repository, idGenerator, input);

		expect(change.ok).toBe(true);
		expect(storedIds()).toEqual(["a", "b", "new-id"]);
	});

	it("updates a station", () => {
		updateRadioStationUseCase(repository, "a", input);

		expect(value.stations[0]).toMatchObject({ id: "a", ...input });
	});

	it("removes a station", () => {
		removeRadioStationUseCase(repository, "a");

		expect(storedIds()).toEqual(["b"]);
	});

	it("moves a station", () => {
		moveRadioStationUseCase(repository, "b", 0);

		expect(storedIds()).toEqual(["b", "a"]);
	});

	it.each([
		[
			"an invalid add",
			() =>
				addRadioStationUseCase(repository, idGenerator, {
					name: "",
					url: "x",
				}),
		],
		[
			"an invalid update",
			() => updateRadioStationUseCase(repository, "a", { name: "", url: "x" }),
		],
		[
			"an unknown update",
			() => updateRadioStationUseCase(repository, "x", input),
		],
		["an unknown remove", () => removeRadioStationUseCase(repository, "x")],
		["an unknown move", () => moveRadioStationUseCase(repository, "x", 0)],
	])("leaves storage untouched on %s", (_, run) => {
		expect(run().ok).toBe(false);
		expect(update).not.toHaveBeenCalled();
	});
});
