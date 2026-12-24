import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { playRadioStationUseCase } from "./playRadioStationUseCase.js";

const stations = create(RadioStationsSchema, {
	stations: [
		{ id: "stream", url: "http://example.com/live" },
		{ id: "playlist", url: "http://example.com/a.pls" },
	],
});
const profiles = create(MpdProfileStateSchema, { profiles: [{ name: "p" }] });

const setup = () => {
	const execute = vi.fn(async (req: MpdRequest) =>
		create(MpdResponseSchema, {
			command:
				req.command.case === "addid"
					? { case: "addid", value: { id: "7" } }
					: { case: "play", value: {} },
		}),
	);
	const listPlaylistEntries = vi.fn(async () => ["http://m.example.com/"]);
	const input = (stationId: string, profileName = "p") => ({
		stationId,
		profileName,
		radioStationRepository: { get: () => stations, update: vi.fn() },
		radioStationsChangeNotifier: { changed: vi.fn() },
		mpdProfileStateRepository: { get: () => profiles, update: vi.fn() },
		mpdClient: {
			execute,
			listPlaylistEntries,
		} as unknown as MpdClient,
	});
	const sent = () => execute.mock.calls.map(([req]) => req.command);
	return { input, sent, listPlaylistEntries };
};

const playId = (id: string) => ({
	case: "play",
	value: { target: { case: "id", value: id } },
});

describe("playRadioStationUseCase", () => {
	it("adds a plain stream and plays its id", async () => {
		const { input, sent, listPlaylistEntries } = setup();

		const { station } = await playRadioStationUseCase(input("stream"));

		expect(station).toBe(stations.stations[0]);
		expect(sent()).toMatchObject([
			{ case: "addid", value: { uri: "http://example.com/live" } },
			playId("7"),
		]);
		expect(listPlaylistEntries).not.toHaveBeenCalled();
	});

	it("appends a playlist's first stream and plays its id", async () => {
		const { input, sent } = setup();

		await playRadioStationUseCase(input("playlist"));

		expect(sent()).toMatchObject([
			{ case: "addid", value: { uri: "http://m.example.com/" } },
			playId("7"),
		]);
	});

	it.each([
		["an unknown station", "x", "p", "Radio station not found: x"],
		["an unknown profile", "stream", "x", "Unknown MPD profile: x"],
	])("rejects %s without touching MPD", async (_, id, profile, message) => {
		const { input, sent, listPlaylistEntries } = setup();

		await expect(playRadioStationUseCase(input(id, profile))).rejects.toThrow(
			message,
		);
		expect(sent()).toEqual([]);
		expect(listPlaylistEntries).not.toHaveBeenCalled();
	});

	it("rejects an empty playlist without playing", async () => {
		const { input, sent, listPlaylistEntries } = setup();
		listPlaylistEntries.mockResolvedValue([]);

		await expect(playRadioStationUseCase(input("playlist"))).rejects.toThrow(
			"The playlist has no playable entry",
		);
		expect(sent()).toEqual([]);
	});
});
