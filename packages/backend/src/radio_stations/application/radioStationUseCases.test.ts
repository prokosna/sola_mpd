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
	const notifier = { changed: vi.fn() };

	const storedIds = () => value.stations.map((station) => station.id);

	beforeEach(() => {
		value = stored;
		update.mockClear();
		notifier.changed.mockClear();
	});

	it("lists the stored stations", () => {
		expect(listRadioStationsUseCase(repository)).toBe(stored);
	});

	it("adds a station with a generated id", () => {
		const change = addRadioStationUseCase(
			repository,
			notifier,
			idGenerator,
			input,
		);

		expect(change.ok).toBe(true);
		expect(storedIds()).toEqual(["a", "b", "new-id"]);
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it("updates a station", () => {
		updateRadioStationUseCase(repository, notifier, "a", input);

		expect(value.stations[0]).toMatchObject({ id: "a", ...input });
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it("removes a station", () => {
		removeRadioStationUseCase(repository, notifier, "a");

		expect(storedIds()).toEqual(["b"]);
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it("moves a station", () => {
		moveRadioStationUseCase(repository, notifier, "b", 0);

		expect(storedIds()).toEqual(["b", "a"]);
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it.each([
		[
			"an invalid add",
			() =>
				addRadioStationUseCase(repository, notifier, idGenerator, {
					name: "",
					url: "x",
				}),
		],
		[
			"an invalid update",
			() =>
				updateRadioStationUseCase(repository, notifier, "a", {
					name: "",
					url: "x",
				}),
		],
		[
			"an unknown update",
			() => updateRadioStationUseCase(repository, notifier, "x", input),
		],
		[
			"an unknown remove",
			() => removeRadioStationUseCase(repository, notifier, "x"),
		],
		[
			"an unknown move",
			() => moveRadioStationUseCase(repository, notifier, "x", 0),
		],
	])("leaves storage untouched on %s", (_, run) => {
		expect(run().ok).toBe(false);
		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
