import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { RadioStationsSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { enqueueRadioStationUseCase } from "./enqueueRadioStationUseCase.js";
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
	const appendFirstPlaylistEntry = vi.fn(
		async (): Promise<string | undefined> => "9",
	);
	const input = (stationId: string, profileName = "p") => ({
		stationId,
		profileName,
		radioStationRepository: { get: () => stations, update: vi.fn() },
		mpdProfileStateRepository: { get: () => profiles, update: vi.fn() },
		mpdClient: {
			execute,
			appendFirstPlaylistEntry,
		} as unknown as MpdClient,
	});
	const sent = () => execute.mock.calls.map(([req]) => req.command);
	return { input, sent, appendFirstPlaylistEntry };
};

const playId = (id: string) => ({
	case: "play",
	value: { target: { case: "id", value: id } },
});

describe("playRadioStationUseCase", () => {
	it("adds a plain stream and plays its id", async () => {
		const { input, sent, appendFirstPlaylistEntry } = setup();

		const { station } = await playRadioStationUseCase(input("stream"));

		expect(station).toBe(stations.stations[0]);
		expect(sent()).toMatchObject([
			{ case: "addid", value: { uri: "http://example.com/live" } },
			playId("7"),
		]);
		expect(appendFirstPlaylistEntry).not.toHaveBeenCalled();
	});

	it("appends one playlist entry and plays its id", async () => {
		const { input, sent, appendFirstPlaylistEntry } = setup();

		await playRadioStationUseCase(input("playlist"));

		expect(appendFirstPlaylistEntry).toHaveBeenCalledExactlyOnceWith(
			profiles.profiles[0],
			"http://example.com/a.pls",
		);
		expect(sent()).toMatchObject([playId("9")]);
	});

	it.each([
		["an unknown station", "x", "p", "Radio station not found: x"],
		["an unknown profile", "stream", "x", "Unknown MPD profile: x"],
	])("rejects %s without touching MPD", async (_, id, profile, message) => {
		const { input, sent, appendFirstPlaylistEntry } = setup();

		await expect(playRadioStationUseCase(input(id, profile))).rejects.toThrow(
			message,
		);
		expect(sent()).toEqual([]);
		expect(appendFirstPlaylistEntry).not.toHaveBeenCalled();
	});

	it("rejects an empty playlist without playing", async () => {
		const { input, sent, appendFirstPlaylistEntry } = setup();
		appendFirstPlaylistEntry.mockResolvedValue(undefined);

		await expect(playRadioStationUseCase(input("playlist"))).rejects.toThrow(
			"The playlist has no playable entry",
		);
		expect(sent()).toEqual([]);
	});
});

describe("enqueueRadioStationUseCase", () => {
	it.each([
		["stream", "7"],
		["playlist", "9"],
	])("appends a %s without playing it", async (id, songId) => {
		const { input, sent } = setup();

		await expect(enqueueRadioStationUseCase(input(id))).resolves.toMatchObject({
			songId,
		});
		expect(sent().map((command) => command.case)).not.toContain("play");
	});
});
