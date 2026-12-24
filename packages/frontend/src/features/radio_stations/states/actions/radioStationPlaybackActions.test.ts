import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom, createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { RadioStationService } from "../../services/RadioStationService";
import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";
import { addRadioStationToQueueActionAtom } from "./addRadioStationToQueueActionAtom";
import { playRadioStationActionAtom } from "./playRadioStationActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const profileState = vi.hoisted(() => ({
	name: undefined as string | undefined,
}));

vi.mock("../../../profile", () => ({
	currentMpdProfileAtom: atom(() =>
		profileState.name === undefined
			? undefined
			: create(MpdProfileSchema, { name: profileState.name }),
	),
}));

const station = create(RadioStationSchema, { id: "a", name: "A" });

const setup = (service: Partial<RadioStationService>) => {
	const store = createStore();
	store.set(radioStationServiceAtom, service as RadioStationService);
	return store;
};

describe.each([
	["play", playRadioStationActionAtom],
	["enqueue", addRadioStationToQueueActionAtom],
] as const)("%s radio station action", (operation, actionAtom) => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
		vi.spyOn(console, "error").mockImplementation(() => {});
		profileState.name = "p";
	});

	const expectError = (description: string) =>
		expect(showNotification).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ status: "error", description }),
		);

	it("asks the backend with the current profile's name", async () => {
		const call = vi.fn(async () => station);

		await setup({ [operation]: call }).set(actionAtom, station);

		expect(call).toHaveBeenCalledExactlyOnceWith("a", "p");
	});

	it("reports the backend's error", async () => {
		const call = vi.fn(async () => {
			throw new Error("The playlist has no playable entry");
		});

		await setup({ [operation]: call }).set(actionAtom, station);

		expectError("The playlist has no playable entry");
	});

	it("reports a missing profile", async () => {
		profileState.name = undefined;
		const call = vi.fn(async () => station);

		await setup({ [operation]: call }).set(actionAtom, station);

		expect(call).not.toHaveBeenCalled();
		expectError("No MPD profile is selected.");
	});
});
