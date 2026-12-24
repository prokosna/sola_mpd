import { create } from "@bufbuild/protobuf";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { RadioStationService } from "../../services/RadioStationService";
import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";
import { radioStationsAsyncAtom } from "../atoms/radioStationsAtom";
import { addRadioStationActionAtom } from "./addRadioStationActionAtom";
import { refreshRadioStationsActionAtom } from "./refreshRadioStationsActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const stationA = create(RadioStationSchema, { id: "a" });
const stationB = create(RadioStationSchema, { id: "b" });
const input = { name: "B", url: "http://example.com/b" };

const setup = (service: Partial<RadioStationService>) => {
	const store = createStore();
	store.set(radioStationServiceAtom, service as RadioStationService);
	return store;
};

describe("radio station actions", () => {
	it("takes the list the backend returned, and lists again on refresh", async () => {
		const list = vi.fn(async () => [stationA]);
		const store = setup({ list, add: async () => [stationA, stationB] });
		await expect(store.get(radioStationsAsyncAtom)).resolves.toEqual([
			stationA,
		]);

		await store.set(addRadioStationActionAtom, input);
		expect(store.get(radioStationsAsyncAtom)).toEqual([stationA, stationB]);

		await store.set(refreshRadioStationsActionAtom);
		expect(await store.get(radioStationsAsyncAtom)).toEqual([stationA]);
		expect(list).toHaveBeenCalledTimes(2);
	});

	it("refetches for a client that has never written the list", async () => {
		const list = vi
			.fn<RadioStationService["list"]>()
			.mockResolvedValueOnce([stationA])
			.mockResolvedValueOnce([stationA, stationB]);
		const store = setup({ list });
		await store.get(radioStationsAsyncAtom);

		await store.set(refreshRadioStationsActionAtom);

		expect(list).toHaveBeenCalledTimes(2);
		expect(await store.get(radioStationsAsyncAtom)).toEqual([
			stationA,
			stationB,
		]);
	});

	it("refetches on every refresh", async () => {
		const list = vi
			.fn<RadioStationService["list"]>()
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce([stationA])
			.mockResolvedValueOnce([stationB]);
		const store = setup({ list });
		await store.get(radioStationsAsyncAtom);

		await store.set(refreshRadioStationsActionAtom);
		await store.set(refreshRadioStationsActionAtom);

		expect(list).toHaveBeenCalledTimes(3);
		expect(await store.get(radioStationsAsyncAtom)).toEqual([stationB]);
	});

	it("keeps the list and reports a rejected change", async () => {
		const store = setup({
			list: async () => [stationA],
			add: async () => {
				throw new Error("URL is already registered.");
			},
		});
		await store.get(radioStationsAsyncAtom);

		await expect(store.set(addRadioStationActionAtom, input)).resolves.toBe(
			"URL is already registered.",
		);
		await expect(store.get(radioStationsAsyncAtom)).resolves.toEqual([
			stationA,
		]);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ status: "error" }),
		);
	});
});
