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
		expect(client.readBinary).toHaveBeenCalledWith(command, "a\\b/c.flac", {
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

describe("MpdClientMpd3 readSongTags", () => {
	beforeEach(() => {
		connect.mockClear();
		vi.spyOn(console, "info").mockImplementation(() => {});
	});

	const setup = (...records: Record<string, unknown>[]) => {
		const client = new FakeClient();
		client.streamCommand.mockResolvedValueOnce(
			new ReadableStream<Record<string, unknown>>({
				start(controller) {
					for (const record of records) {
						controller.enqueue(record);
					}
					controller.close();
				},
			}),
		);
		connect.mockResolvedValueOnce(client);
		const read = () =>
			new MpdClientMpd3().readSongTags(createProfile(), "a/b.flac");
		return { client, read };
	};

	it("returns every value of every tag", async () => {
		const { client, read } = setup({
			file: "a/b.flac",
			Artist: ["One", "Two"],
			Album: "Three",
		});

		await expect(read()).resolves.toEqual({
			Artist: ["One", "Two"],
			Album: ["Three"],
		});
		expect(client.streamCommand).toHaveBeenCalledWith({
			name: "lsinfo",
			args: ["a/b.flac"],
		});
	});

	it.each([
		["no record", []],
		["only other records", [{ file: "a/b.flac/c.flac", Album: "x" }]],
	])("returns undefined for %s", async (_label, records) => {
		await expect(setup(...records).read()).resolves.toBeUndefined();
	});

	it("returns undefined for a missing path", async () => {
		const { client, read } = setup();
		client.streamCommand.mockReset();
		client.streamCommand.mockRejectedValueOnce(
			new MpdError("ACK [50@0] {lsinfo} No such directory"),
		);

		await expect(read()).resolves.toBeUndefined();
	});

	it("rejects on other errors", async () => {
		const { client, read } = setup();
		client.streamCommand.mockReset();
		client.streamCommand.mockRejectedValueOnce(new Error("socket closed"));

		await expect(read()).rejects.toThrow("socket closed");
	});
});

describe("MpdClientMpd3 listPlaylistEntries", () => {
	beforeEach(() => {
		connect.mockClear();
	});

	const prepare = async (records: Record<string, unknown>[]) => {
		const profile = createProfile();
		await mpdClientMpd3.subscribe(profile, () => {});
		const client = await connectedClient(0);
		client.streamCommand.mockResolvedValue(
			new ReadableStream({
				start(controller) {
					for (const record of records) {
						controller.enqueue(record);
					}
					controller.close();
				},
			}),
		);
		return { profile, client };
	};

	it("returns the file values without touching the queue", async () => {
		const { profile, client } = await prepare([
			{ file: "http://example.com/1" },
			{ file: "http://example.com/2" },
		]);

		await expect(
			mpdClientMpd3.listPlaylistEntries(profile, "http://example.com/a.pls"),
		).resolves.toEqual(["http://example.com/1", "http://example.com/2"]);
		expect(client.streamCommand).toHaveBeenCalledExactlyOnceWith({
			name: "listplaylist",
			args: ["http://example.com/a.pls"],
		});
		expect(client.sendCommands).not.toHaveBeenCalled();
	});

	it("stops collecting at 256 entries", async () => {
		const { profile } = await prepare(
			Array.from({ length: 300 }, (_, i) => ({ file: `${i}` })),
		);

		await expect(
			mpdClientMpd3.listPlaylistEntries(profile, "http://e.com/a.pls"),
		).resolves.toHaveLength(256);
	});
});

describe("MpdClientMpd3 pruneProfiles", () => {
	beforeEach(() => {
		connect.mockClear();
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	it("disconnects and evicts deleted profiles while keeping active profiles", async () => {
		const mpd = new MpdClientMpd3();
		const active = createProfile();
		const deleted = createProfile();
		const activeClient = new FakeClient();
		const deletedClient = new FakeClient();
		connect
			.mockResolvedValueOnce(activeClient)
			.mockResolvedValueOnce(deletedClient);

		await mpd.execute(
			create(MpdRequestSchema, {
				profile: active,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		await mpd.execute(
			create(MpdRequestSchema, {
				profile: deleted,
				command: { case: "listAllSongs", value: {} },
			}),
		);

		mpd.pruneProfiles([active]);

		await vi.waitFor(() => {
			expect(deletedClient.disconnect).toHaveBeenCalledTimes(1);
		});
		expect(activeClient.disconnect).not.toHaveBeenCalled();

		// Active profile reuses its cached connection and allSongsCache.
		await mpd.execute(
			create(MpdRequestSchema, {
				profile: active,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		expect(connect).toHaveBeenCalledTimes(2);
		expect(activeClient.streamCommand).toHaveBeenCalledTimes(1);

		// Deleted profile must reconnect and refetch if used again.
		const reconnectedClient = new FakeClient();
		connect.mockResolvedValueOnce(reconnectedClient);
		await mpd.execute(
			create(MpdRequestSchema, {
				profile: deleted,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		expect(connect).toHaveBeenCalledTimes(3);
		expect(reconnectedClient.streamCommand).toHaveBeenCalledTimes(1);
	});

	it.each([
		["name", { name: "renamed" }],
		["host", { host: "other-host" }],
		["port", { port: 6699 }],
		["password", { password: "secret" }],
	] as const)(
		"disconnects and evicts a profile when its %s changes",
		async (_field, patch) => {
			const mpd = new MpdClientMpd3();
			const original = createProfile();
			const originalClient = new FakeClient();
			connect.mockResolvedValueOnce(originalClient);

			await mpd.execute(
				create(MpdRequestSchema, {
					profile: original,
					command: { case: "listAllSongs", value: {} },
				}),
			);

			const modified = create(MpdProfileSchema, {
				...original,
				...patch,
			});
			mpd.pruneProfiles([modified]);

			await vi.waitFor(() => {
				expect(originalClient.disconnect).toHaveBeenCalledTimes(1);
			});

			const nextClient = new FakeClient();
			connect.mockResolvedValueOnce(nextClient);
			await mpd.execute(
				create(MpdRequestSchema, {
					profile: original,
					command: { case: "listAllSongs", value: {} },
				}),
			);
			expect(connect).toHaveBeenCalledTimes(2);
			expect(nextClient.streamCommand).toHaveBeenCalledTimes(1);
		},
	);

	it("continues pruning other stale profiles when one disconnect fails", async () => {
		const mpd = new MpdClientMpd3();
		const failingProfile = createProfile();
		const healthyProfile = createProfile();
		const failingClient = new FakeClient();
		const healthyClient = new FakeClient();
		failingClient.disconnect.mockRejectedValueOnce(new Error("dead socket"));
		connect
			.mockResolvedValueOnce(failingClient)
			.mockResolvedValueOnce(healthyClient);

		const callback = vi.fn();
		await mpd.subscribe(failingProfile, callback);
		await mpd.subscribe(healthyProfile, callback);

		expect(mpd.pruneProfiles([])).toBeUndefined();
		await vi.waitFor(() => {
			expect(failingClient.disconnect).toHaveBeenCalledTimes(1);
			expect(healthyClient.disconnect).toHaveBeenCalledTimes(1);
			// Subscriptions on both clients are cleaned up even when disconnect failed without emitting close.
			expect(failingClient.listenerCount("system")).toBe(0);
			expect(healthyClient.listenerCount("system")).toBe(0);
		});
	});

	it("evicts a removed profile immediately even when its connection never settles", async () => {
		const mpd = new MpdClientMpd3();
		const active = createProfile();
		const hanging = createProfile();
		const activeClient = new FakeClient();
		connect
			.mockResolvedValueOnce(activeClient)
			.mockReturnValueOnce(new Promise(() => {}));

		await mpd.execute(
			create(MpdRequestSchema, {
				profile: active,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		// Start a connection that never settles for the hanging profile.
		void mpd.execute(
			create(MpdRequestSchema, {
				profile: hanging,
				command: { case: "listAllSongs", value: {} },
			}),
		);

		expect(mpd.pruneProfiles([active])).toBeUndefined();

		// Active profile stays cached; hanging profile was evicted and must reconnect.
		await mpd.execute(
			create(MpdRequestSchema, {
				profile: active,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		expect(connect).toHaveBeenCalledTimes(2);

		const recoveredClient = new FakeClient();
		connect.mockResolvedValueOnce(recoveredClient);
		await mpd.execute(
			create(MpdRequestSchema, {
				profile: hanging,
				command: { case: "listAllSongs", value: {} },
			}),
		);
		expect(connect).toHaveBeenCalledTimes(3);
		expect(recoveredClient.streamCommand).toHaveBeenCalledTimes(1);
	});
});
