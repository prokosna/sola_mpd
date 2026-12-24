import {
	create,
	fromBinary,
	type MessageInitShape,
	toBinary,
} from "@bufbuild/protobuf";
import {
	SOCKETIO_RADIO_STATION_COMMAND,
	SOCKETIO_RADIO_STATIONS_CHANGED,
} from "@sola_mpd/shared/src/const/socketio.js";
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
	const appendFirstPlaylistEntry = vi.fn<MpdClient["appendFirstPlaylistEntry"]>(
		async () => "9",
	);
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
				appendFirstPlaylistEntry,
			} as unknown as MpdClient,
		});
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("registers a single channel", () => {
		expect(fake.channels()).toEqual([SOCKETIO_RADIO_STATION_COMMAND]);
	});

	it("lists stations without broadcasting", async () => {
		const result = await send({ case: "list", value: {} });

		expect(namesOf(result)).toEqual(["A"]);
		expect(fake.broadcast).not.toHaveBeenCalled();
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
		"returns the full list and notifies other peers after %s",
		async (_, command, expected) => {
			const result = await send(command);

			expect(namesOf(result)).toEqual(expected);
			expect(fake.broadcast).toHaveBeenCalledExactlyOnceWith(
				SOCKETIO_RADIO_STATIONS_CHANGED,
				new Uint8Array(0),
				{ except: "sender" },
			);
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
		expect(fake.broadcast).not.toHaveBeenCalled();
	});

	it.each(["play", "enqueue"] as const)(
		"returns the station without notifying peers after %s",
		async (name) => {
			const result = await send({
				case: name,
				value: { id: "a", profileName: "p" },
			});

			expect(result).toMatchObject({ case: "station", value: { name: "A" } });
			expect(execute).toHaveBeenCalled();
			expect(fake.broadcast).not.toHaveBeenCalled();
		},
	);

	it.each<[string, Command]>([
		["station", { case: "play", value: { id: "x", profileName: "p" } }],
		["profile", { case: "enqueue", value: { id: "a", profileName: "x" } }],
	])("responds with an error on an unknown %s", async (_, command) => {
		const result = await send(command);

		expect(result.case).toBe("error");
		expect(execute).not.toHaveBeenCalled();
		expect(fake.broadcast).not.toHaveBeenCalled();
	});

	it.each([
		["execute", "http://example.com/a", execute],
		[
			"appendFirstPlaylistEntry",
			"http://example.com/a.pls",
			appendFirstPlaylistEntry,
		],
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
		expect(fake.broadcast).not.toHaveBeenCalled();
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
		expect(fake.broadcast).not.toHaveBeenCalled();
	});

	it("still succeeds when the broadcast fails", async () => {
		fake.broadcast.mockImplementation(() => {
			throw new Error("broadcast failed");
		});

		const result = await send({ case: "remove", value: { id: "a" } });

		expect(namesOf(result)).toEqual([]);
	});
});
