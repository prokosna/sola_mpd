import { EventEmitter } from "node:events";
import { ReadableStream, TransformStream } from "node:stream/web";
import { create } from "@bufbuild/protobuf";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	type MpdEvent,
	MpdEvent_EventType,
} from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

class FakeClient extends EventEmitter {
	PROTOCOL_VERSION = "0.24.0";
	sendCommand = vi.fn(async () => "OK");
	sendCommands = vi.fn(async (_commands: unknown[]) => "OK");
	streamCommand = vi.fn(
		async () =>
			new ReadableStream<Record<string, unknown>>({
				start(controller) {
					controller.enqueue({ file: "track.flac" });
					controller.close();
				},
			}),
	);
	readBinary = vi.fn(
		async (
			_command: string,
			_uri: string,
			_options: { maxBytes: number },
		): Promise<{ data: Buffer; size: number; type?: string } | undefined> =>
			undefined,
	);
	disconnect = vi.fn(async () => {
		this.emit("close");
	});
}

const connect = vi.fn(async (_config?: unknown) => new FakeClient());

vi.mock("@prokosna/mpd3", async (importOriginal) => ({
	...(await importOriginal<typeof import("@prokosna/mpd3")>()),
	Client: { connect: (...args: unknown[]) => connect(...(args as [unknown])) },
	Command: { cmd: (name: string, args: unknown[]) => ({ name, args }) },
	Parsers: {
		transformToObject: () =>
			new TransformStream<Record<string, unknown>, Record<string, unknown>>(),
		takeFirstObject: async <T>(stream: ReadableStream<T>) => {
			for await (const item of stream) {
				return item;
			}
			return undefined;
		},
		transformToList: () =>
			new TransformStream<Record<string, unknown>, Record<string, unknown>>(),
		aggregateToList: async <T>(stream: ReadableStream<T>) => {
			const items: T[] = [];
			for await (const item of stream) {
				items.push(item);
			}
			return items;
		},
	},
}));

const { BinaryTooLargeError, MpdError } = await import("@prokosna/mpd3");
const { MpdClientMpd3 } = await import("./MpdClientMpd3.js");
const mpdClientMpd3 = new MpdClientMpd3();

let profileSeq = 0;
const createProfile = () =>
	create(MpdProfileSchema, {
		name: "default",
		host: "localhost",
		port: 6600 + ++profileSeq,
		password: "",
	});

const connectedClient = async (index: number): Promise<FakeClient> =>
	(await connect.mock.results[index].value) as FakeClient;

describe("MpdClientMpd3 subscriptions", () => {
	beforeEach(() => {
		connect.mockClear();
		vi.spyOn(console, "info").mockImplementation(() => {});
	});

	it("maps idle subsystems to event types", async () => {
		const events: MpdEvent[] = [];
		await mpdClientMpd3.subscribe(createProfile(), (e) => events.push(e));
		const client = await connectedClient(0);

		client.emit("system", "player");
		client.emit("system", "playlist");

		expect(events.map((e) => e.eventType)).toEqual([
			MpdEvent_EventType.PLAYER,
			MpdEvent_EventType.PLAY_QUEUE,
		]);
	});

	it.each([
		[
			"after mpd3 gives up reconnecting",
			new Error("max reconnection attempts"),
		],
		["on a clean disconnect", undefined],
	])("reports DISCONNECTED once %s", async (_, error) => {
		const events: MpdEvent[] = [];
		await mpdClientMpd3.subscribe(createProfile(), (e) => events.push(e));
		const client = await connectedClient(0);

		client.emit("close", error);
		client.emit("close");
		client.emit("system", "player");

		expect(events.map((e) => e.eventType)).toEqual([
			MpdEvent_EventType.DISCONNECTED,
		]);
	});

	it("opens a new connection when subscribing after a close", async () => {
		const profile = createProfile();
		await mpdClientMpd3.subscribe(profile, () => {});
		(await connectedClient(0)).emit("close", new Error("gone"));

		const events: MpdEvent[] = [];
		await mpdClientMpd3.subscribe(profile, (e) => events.push(e));

		expect(connect).toHaveBeenCalledTimes(2);
		(await connectedClient(1)).emit("system", "mixer");
		expect(events).toHaveLength(1);
	});

	it("unsubscribes a closed subscription without reconnecting", async () => {
		const profile = createProfile();
		const handle = await mpdClientMpd3.subscribe(profile, () => {});
		(await connectedClient(0)).emit("close", new Error("gone"));

		await expect(mpdClientMpd3.unsubscribe(profile, handle)).resolves.toBe(
			true,
		);
		expect(connect).toHaveBeenCalledTimes(1);
	});

	it("stops forwarding events after unsubscribing", async () => {
		const profile = createProfile();
		const callback = vi.fn();
		const handle = await mpdClientMpd3.subscribe(profile, callback);
		const client = await connectedClient(0);

		await mpdClientMpd3.unsubscribe(profile, handle);
		client.emit("system", "player");
		client.emit("close");

		expect(callback).not.toHaveBeenCalled();
		expect(client.listenerCount("system")).toBe(0);
	});

	it("bounds how long a command may wait on a silent connection", async () => {
		await mpdClientMpd3.subscribe(createProfile(), () => {});

		expect(connect).toHaveBeenCalledWith(
			expect.objectContaining({ commandTimeout: 10_000 }),
		);
	});

	it("keeps the cached connection when an uncached ping client closes", async () => {
		const profile = createProfile();
		const callback = vi.fn();
		await mpdClientMpd3.subscribe(profile, callback);

		await mpdClientMpd3.execute(
			create(MpdRequestSchema, {
				profile,
				command: { case: "ping", value: {} },
			}),
		);
		await mpdClientMpd3.subscribe(profile, () => {});

		expect(connect).toHaveBeenCalledTimes(2);
		expect(callback).not.toHaveBeenCalled();
	});

	it("evicts allSongsCache on database idle events even without UI subscribers", async () => {
		const profile = createProfile();
		const req = create(MpdRequestSchema, {
			profile,
			command: { case: "listAllSongs", value: {} },
		});

		await mpdClientMpd3.execute(req);
		await mpdClientMpd3.execute(req);
		const client = await connectedClient(0);
		expect(client.streamCommand).toHaveBeenCalledTimes(1);

		client.emit("system", "database");
		await mpdClientMpd3.execute(req);
		expect(client.streamCommand).toHaveBeenCalledTimes(2);
	});
});

describe("MpdClientMpd3 addid", () => {
	beforeEach(() => {
		connect.mockClear();
		vi.spyOn(console, "info").mockImplementation(() => {});
	});

	const addIdWithAnswer = async (answer: Record<string, unknown>) => {
		const profile = createProfile();
		await mpdClientMpd3.subscribe(profile, () => {});
		(await connectedClient(0)).streamCommand.mockResolvedValue(
			new ReadableStream<Record<string, unknown>>({
				start(controller) {
					controller.enqueue(answer);
					controller.close();
				},
			}),
		);
		return mpdClientMpd3.execute(
			create(MpdRequestSchema, {
				profile,
				command: {
					case: "addid",
					value: { uri: "https://example.com/live" },
				},
			}),
		);
	};

	it("returns the id MPD assigned", async () => {
		const res = await addIdWithAnswer({ Id: "123" });

		expect(res.command).toMatchObject({
			case: "addid",
			value: { id: "123" },
		});
	});

	it("fails when MPD answers without an id", async () => {
		await expect(addIdWithAnswer({})).rejects.toThrow("Invalid addid response");
	});
});

describe("MpdClientMpd3 pictures", () => {
	beforeEach(() => {
		connect.mockClear();
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	const setup = async () => {
		const client = new FakeClient();
		connect.mockResolvedValueOnce(client);
		return { client, mpd: new MpdClientMpd3(), profile: createProfile() };
	};

	it.each([
		["readEmbeddedPicture", "readpicture"],
		["readFolderPicture", "albumart"],
	] as const)("%s reads with %s", async (method, command) => {
		const { client, mpd, profile } = await setup();
		const data = Buffer.from([1, 2, 3]);
		client.readBinary.mockResolvedValueOnce({
			data,
			size: 3,
			type: "image/png",
		});

		await expect(mpd[method](profile, "a\\b/c.flac")).resolves.toEqual({
			data,
			mimeType: "image/png",
		});
		expect(client.readBinary).toHaveBeenCalledWith(command, "a\\\\b/c.flac", {
			maxBytes: 16 * 1024 * 1024,
		});
	});

	it("returns undefined when there is no binary data", async () => {
		const { mpd, profile } = await setup();

		await expect(
			mpd.readEmbeddedPicture(profile, "a.flac"),
		).resolves.toBeUndefined();
	});

	it.each([
		["a missing image", new MpdError("ACK [50@0] {albumart} No file exists")],
		["an old server", new MpdError('ACK [5@0] {} unknown command "albumart"')],
		["an oversized picture", new BinaryTooLargeError(2, 1)],
	])("returns undefined for %s", async (_label, error) => {
		const { client, mpd, profile } = await setup();
		client.readBinary.mockRejectedValueOnce(error);

		await expect(
			mpd.readFolderPicture(profile, "a.flac"),
		).resolves.toBeUndefined();
	});

	it.each([
		["other MPD errors", new MpdError("ACK [4@0] {albumart} denied")],
		["connection errors", new Error("socket closed")],
	])("rejects on %s", async (_label, error) => {
		const { client, mpd, profile } = await setup();
		client.readBinary.mockRejectedValueOnce(error);

		await expect(mpd.readFolderPicture(profile, "a.flac")).rejects.toBe(error);
	});
});

describe("MpdClientMpd3 appendFirstPlaylistEntry", () => {
	beforeEach(() => {
		connect.mockClear();
	});

	const prepare = async (response: string) => {
		const profile = createProfile();
		await mpdClientMpd3.subscribe(profile, () => {});
		const client = await connectedClient(0);
		client.streamCommand.mockResolvedValue(
			new ReadableStream({
				start(controller) {
					controller.enqueue({ playlist: "4" });
					controller.close();
				},
			}),
		);
		client.sendCommands.mockResolvedValue(response);
		return { profile, client };
	};

	const response = (lengthAfter: number) =>
		[
			"playlistlength: 0",
			"list_OK",
			"list_OK",
			`playlistlength: ${lengthAfter}`,
			"list_OK",
			"cpos: 0",
			"Id: 11",
			"list_OK",
			"OK",
		].join("\n");

	it("loads one entry in a single command list and returns its id", async () => {
		const { profile, client } = await prepare(response(1));

		await expect(
			mpdClientMpd3.appendFirstPlaylistEntry(
				profile,
				"http://example.com/a\\b.pls",
			),
		).resolves.toBe("11");
		expect(client.sendCommands).toHaveBeenCalledExactlyOnceWith([
			{ name: "status", args: [] },
			{ name: "load", args: ["http://example.com/a\\\\b.pls", "0:1"] },
			{ name: "status", args: [] },
			{ name: "plchangesposid", args: ["4"] },
		]);
	});

	it("resolves to undefined when nothing was appended", async () => {
		const { profile } = await prepare(response(0));

		await expect(
			mpdClientMpd3.appendFirstPlaylistEntry(profile, "http://e.com/a.pls"),
		).resolves.toBeUndefined();
	});

	it("rejects a URI with control characters before talking to MPD", async () => {
		await expect(
			mpdClientMpd3.appendFirstPlaylistEntry(createProfile(), "a\nclear"),
		).rejects.toThrow("control characters");
		expect(connect).not.toHaveBeenCalled();
	});
});
