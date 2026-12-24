import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { enqueueRadioStationUseCase } from "./enqueueRadioStationUseCase.js";

const stations = create(RadioStationsSchema, {
	stations: [
		{ id: "stream", url: "http://example.com/live" },
		{ id: "playlist", url: "http://example.com/a.pls" },
	],
});
const profiles = create(MpdProfileStateSchema, { profiles: [{ name: "p" }] });
const mirrors = ["http://m1.example.com/", "http://m2.example.com/"];

const setup = () => {
	let value: RadioStations = stations;
	const update = vi.fn((next: RadioStations) => {
		value = next;
	});
	const notifier = { changed: vi.fn() };
	const execute = vi.fn(async (_req: MpdRequest) =>
		create(MpdResponseSchema, {
			command: { case: "addid", value: { id: "7" } },
		}),
	);
	const listPlaylistEntries = vi.fn(async () => mirrors);
	const input = (stationId: string, profileName = "p") => ({
		stationId,
		profileName,
		radioStationRepository: { get: () => value, update },
		radioStationsChangeNotifier: notifier,
		mpdProfileStateRepository: { get: () => profiles, update: vi.fn() },
		mpdClient: { execute, listPlaylistEntries } as unknown as MpdClient,
	});
	const sent = () => execute.mock.calls.map(([req]) => req.command);
	const edit = (next: RadioStations) => {
		value = next;
	};
	return {
		input,
		sent,
		edit,
		execute,
		update,
		notifier,
		listPlaylistEntries,
	};
};

const addid = (uri: string) => ({ case: "addid", value: { uri } });

describe("enqueueRadioStationUseCase", () => {
	it("appends a plain stream as registered", async () => {
		const { input, sent, update, notifier, listPlaylistEntries } = setup();

		await expect(
			enqueueRadioStationUseCase(input("stream")),
		).resolves.toMatchObject({ songId: "7" });
		expect(sent()).toMatchObject([addid("http://example.com/live")]);
		expect(listPlaylistEntries).not.toHaveBeenCalled();
		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it("records a playlist's mirrors and appends the first", async () => {
		const { input, sent, update, notifier, listPlaylistEntries } = setup();

		const { station, songId } = await enqueueRadioStationUseCase(
			input("playlist"),
		);

		expect(listPlaylistEntries).toHaveBeenCalledExactlyOnceWith(
			profiles.profiles[0],
			"http://example.com/a.pls",
		);
		expect(station.resolvedStreamUrls).toEqual(mirrors);
		expect(songId).toBe("7");
		expect(sent()).toMatchObject([addid(mirrors[0])]);
		expect(update).toHaveBeenCalledOnce();
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it("writes nothing when the resolution is already known", async () => {
		const { input, update, notifier } = setup();
		await enqueueRadioStationUseCase(input("playlist"));
		update.mockClear();
		notifier.changed.mockClear();

		await enqueueRadioStationUseCase(input("playlist"));

		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it("returns what was queued when the URL changed while resolving", async () => {
		const { input, sent, edit, update, notifier, listPlaylistEntries } =
			setup();
		const edited = create(RadioStationsSchema, {
			stations: [{ id: "playlist", url: "http://example.com/other.pls" }],
		});
		listPlaylistEntries.mockImplementation(async () => {
			edit(edited);
			return mirrors;
		});

		const { station } = await enqueueRadioStationUseCase(input("playlist"));

		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
		expect(station).toBe(stations.stations[1]);
		expect(sent()).toMatchObject([addid(mirrors[0])]);
	});

	it("returns the station it started with when removed while resolving", async () => {
		const { input, edit, update, notifier, listPlaylistEntries } = setup();
		listPlaylistEntries.mockImplementation(async () => {
			edit(create(RadioStationsSchema));
			return mirrors;
		});

		const { station } = await enqueueRadioStationUseCase(input("playlist"));

		expect(station).toBe(stations.stations[1]);
		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it("keeps a rename made while resolving", async () => {
		const { input, edit, update, notifier, listPlaylistEntries } = setup();
		listPlaylistEntries.mockImplementation(async () => {
			edit(
				create(RadioStationsSchema, {
					stations: [
						{ id: "playlist", name: "New", url: "http://example.com/a.pls" },
					],
				}),
			);
			return mirrors;
		});

		const { station } = await enqueueRadioStationUseCase(input("playlist"));

		expect(station).toMatchObject({
			name: "New",
			resolvedStreamUrls: mirrors,
		});
		expect(update).toHaveBeenCalledOnce();
		expect(notifier.changed).toHaveBeenCalledOnce();
	});

	it("saves and notifies before appending", async () => {
		const { input, execute, update, notifier } = setup();

		await enqueueRadioStationUseCase(input("playlist"));

		const [saved] = update.mock.invocationCallOrder;
		const [notified] = notifier.changed.mock.invocationCallOrder;
		const [appended] = execute.mock.invocationCallOrder;
		expect(saved).toBeLessThan(notified);
		expect(notified).toBeLessThan(appended);
	});

	it("still appends when saving the mirrors fails", async () => {
		const { input, sent, update, notifier } = setup();
		update.mockImplementation(() => {
			throw new Error("disk full");
		});
		const log = vi.spyOn(console, "error").mockImplementation(() => {});

		await expect(
			enqueueRadioStationUseCase(input("playlist")),
		).resolves.toMatchObject({ songId: "7" });
		expect(sent()).toMatchObject([addid(mirrors[0])]);
		expect(notifier.changed).not.toHaveBeenCalled();
		expect(log).toHaveBeenCalledOnce();
		log.mockRestore();
	});

	it.each([
		["an unknown station", "x", "p", "Radio station not found: x"],
		["an unknown profile", "stream", "x", "Unknown MPD profile: x"],
	])("rejects %s without touching MPD", async (_, id, profile, message) => {
		const { input, sent, listPlaylistEntries } = setup();

		await expect(
			enqueueRadioStationUseCase(input(id, profile)),
		).rejects.toThrow(message);
		expect(sent()).toEqual([]);
		expect(listPlaylistEntries).not.toHaveBeenCalled();
	});

	it("rejects a playlist without a playable entry", async () => {
		const { input, sent, update, notifier, listPlaylistEntries } = setup();
		listPlaylistEntries.mockResolvedValue(["/a.flac"]);

		await expect(enqueueRadioStationUseCase(input("playlist"))).rejects.toThrow(
			"The playlist has no playable entry",
		);
		expect(sent()).toEqual([]);
		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
