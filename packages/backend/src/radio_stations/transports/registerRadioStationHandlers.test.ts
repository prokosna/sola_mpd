import {
	create,
	fromBinary,
	type MessageInitShape,
	toBinary,
} from "@bufbuild/protobuf";
import { SOCKETIO_RADIO_STATION_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	RadioStationRequestSchema,
	RadioStationResponseSchema,
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeMessagingServer } from "../../lib/messaging/fakeMessagingServer.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { registerRadioStationHandlers } from "./registerRadioStationHandlers.js";

type Command = MessageInitShape<typeof RadioStationRequestSchema>["command"];

describe("registerRadioStationHandlers", () => {
	let value: RadioStations;
	const update = vi.fn((next: RadioStations) => {
		value = next;
	});
	const execute = vi.fn(async (_req: MpdRequest) =>
		create(MpdResponseSchema, {
			command: { case: "addid", value: { id: "7" } },
		}),
	);
	const listPlaylistEntries = vi.fn<MpdClient["listPlaylistEntries"]>(
		async () => ["http://m.example.com/"],
	);
	const notifier = { changed: vi.fn() };
	let fake: ReturnType<typeof createFakeMessagingServer>;

	const send = async (command: Command) => {
		const response = await fake.call(
			SOCKETIO_RADIO_STATION_COMMAND,
			toBinary(
				RadioStationRequestSchema,
				create(RadioStationRequestSchema, { command }),
			),
			fake.createPeer("sender").peer,
		);
		return fromBinary(RadioStationResponseSchema, response as Uint8Array)
			.result;
	};

	const namesOf = (result: Awaited<ReturnType<typeof send>>) =>
		result.case === "stations"
			? result.value.stations.map((station) => station.name)
			: result;

	beforeEach(() => {
		value = create(RadioStationsSchema, {
			stations: [{ id: "a", name: "A", url: "http://example.com/a" }],
		});
		update.mockClear();
		notifier.changed.mockClear();
		execute.mockClear();
		fake = createFakeMessagingServer();
		registerRadioStationHandlers(fake.server, {
			radioStationRepository: { get: () => value, update },
			idGenerator: { generate: () => "b" },
			configRepositories: {
				mpdProfileState: {
					get: () =>
						create(MpdProfileStateSchema, { profiles: [{ name: "p" }] }),
					update: vi.fn(),
				},
			},
			mpdClient: {
				execute,
				listPlaylistEntries,
			} as unknown as MpdClient,
			radioStationsChangeNotifier: notifier,
		});
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("registers a single channel", () => {
		expect(fake.channels()).toEqual([SOCKETIO_RADIO_STATION_COMMAND]);
	});

	it("lists stations without announcing a change", async () => {
		const result = await send({ case: "list", value: {} });

		expect(namesOf(result)).toEqual(["A"]);
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it.each<[string, Command, string[]]>([
		[
			"add",
			{ case: "add", value: { name: "B", url: "http://example.com/b" } },
			["A", "B"],
		],
		[
			"update",
			{
				case: "update",
				value: { id: "a", name: "A2", url: "http://example.com/a" },
			},
			["A2"],
		],
		["remove", { case: "remove", value: { id: "a" } }, []],
		["move", { case: "move", value: { id: "a", toIndex: 3 } }, ["A"]],
	])(
		"returns the full list and announces the change after %s",
		async (_, command, expected) => {
			const result = await send(command);

			expect(namesOf(result)).toEqual(expected);
			expect(notifier.changed).toHaveBeenCalledOnce();
		},
	);

	it.each<[string, Command]>([
		["a validation failure", { case: "add", value: { name: "", url: "x" } }],
		["an unknown id", { case: "remove", value: { id: "x" } }],
		["a missing command", { case: undefined }],
	])("responds with an error on %s", async (_, command) => {
		const result = await send(command);

		expect(result.case).toBe("error");
		expect(update).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it.each(["play", "enqueue"] as const)(
		"returns the station of a plain stream without a change after %s",
		async (name) => {
			const result = await send({
				case: name,
				value: { id: "a", profileName: "p" },
			});

			expect(result).toMatchObject({ case: "station", value: { name: "A" } });
			expect(execute).toHaveBeenCalled();
			expect(notifier.changed).not.toHaveBeenCalled();
		},
	);

	it.each(["play", "enqueue"] as const)(
		"announces the mirrors and returns them after %s of a playlist station",
		async (name) => {
			value = create(RadioStationsSchema, {
				stations: [{ id: "a", name: "A", url: "http://example.com/a.pls" }],
			});

			const result = await send({
				case: name,
				value: { id: "a", profileName: "p" },
			});

			expect(result).toMatchObject({
				case: "station",
				value: { resolvedStreamUrls: ["http://m.example.com/"] },
			});
			expect(notifier.changed).toHaveBeenCalledOnce();
		},
	);

	it.each<[string, Command]>([
		["station", { case: "play", value: { id: "x", profileName: "p" } }],
		["profile", { case: "enqueue", value: { id: "a", profileName: "x" } }],
	])("responds with an error on an unknown %s", async (_, command) => {
		const result = await send(command);

		expect(result.case).toBe("error");
		expect(execute).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it.each([
		["execute", "http://example.com/a", execute],
		["listPlaylistEntries", "http://example.com/a.pls", listPlaylistEntries],
	])("responds with MPD's error when %s rejects", async (_, url, operation) => {
		value = create(RadioStationsSchema, {
			stations: [{ id: "a", name: "A", url }],
		});
		operation.mockRejectedValueOnce(new Error("connection lost"));

		const result = await send({
			case: "play",
			value: { id: "a", profileName: "p" },
		});

		expect(result).toMatchObject({
			case: "error",
			value: { message: "connection lost" },
		});
		expect(operation).toHaveBeenCalledOnce();
		expect(notifier.changed).not.toHaveBeenCalled();
	});

	it("responds with an error when persisting fails", async () => {
		update.mockImplementationOnce(() => {
			throw new Error("disk full");
		});

		const result = await send({ case: "remove", value: { id: "a" } });

		expect(result).toMatchObject({
			case: "error",
			value: { message: "disk full" },
		});
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
