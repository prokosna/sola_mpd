import { create } from "@bufbuild/protobuf";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";
import { removeRadioStationUseCase } from "./removeRadioStationUseCase.js";

const stored = create(RadioStationsSchema, {
	stations: [
		{ id: "a", name: "A", url: "http://example.com/a" },
		{ id: "b", name: "B", url: "http://example.com/b" },
	],
});

const setup = () => {
	const repository = { get: () => stored, update: vi.fn() };
	const notifier = { changed: vi.fn() };
	return { repository, notifier };
};

describe("removeRadioStationUseCase", () => {
	it("saves the change, then notifies", () => {
		const { repository, notifier } = setup();

		const change = removeRadioStationUseCase(repository, notifier, "a");

		expect(change.ok).toBe(true);
		expect(repository.update).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				stations: [expect.objectContaining({ id: "b" })],
			}),
		);
		expect(notifier.changed).toHaveBeenCalledOnce();
		expect(repository.update.mock.invocationCallOrder[0]).toBeLessThan(
			notifier.changed.mock.invocationCallOrder[0],
		);
	});

	it("neither saves nor notifies on a rejected change", () => {
		const { repository, notifier } = setup();

		expect(removeRadioStationUseCase(repository, notifier, "x").ok).toBe(false);
		expect(repository.update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
