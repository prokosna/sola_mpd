import { create } from "@bufbuild/protobuf";
import type { CallToolResult } from "@modelcontextprotocol/server";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	type RadioStations,
	RadioStationsSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";

import {
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdResponse,
} from "../application/testHelpers.js";
import { registerRadioStationTools } from "./registerRadioStationTools.js";
import { createFakeMcpServer, parseToolJson } from "./testHelpers.js";

const profiles = create(MpdProfileStateSchema, {
	profiles: [{ name: "main" }, { name: "other" }],
	currentProfile: { name: "main" },
});

const setup = ({ profileState = profiles } = {}) => {
	let stations: RadioStations = create(RadioStationsSchema, {
		stations: [
			{
				id: "a",
				name: "A",
				url: "http://a.example.com/",
				resolvedStreamUrls: ["http://m.example.com/"],
			},
			{ id: "b", name: "B", url: "http://b.example.com/" },
		],
	});
	const update = vi.fn((next: RadioStations) => {
		stations = next;
	});
	const changed = vi.fn();
	const client = makeMpdClient((req) =>
		makeMpdResponse(
			req.command.case === "addid"
				? { command: { case: "addid", value: { id: "7" } } }
				: {},
		),
	);
	const server = createFakeMcpServer();
	registerRadioStationTools(server as never, {
		mpdClient: client,
		libraryIndexRegistry: makeLibraryIndexRegistry(),
		mpdProfileStateRepository: { get: () => profileState, update: vi.fn() },
		radioStationRepository: { get: () => stations, update },
		radioStationsChangeNotifier: { changed },
		idGenerator: { generate: () => "new-id" },
	});
	const sent = () =>
		vi.mocked(client.execute).mock.calls.map(([req]: [MpdRequest]) => req);
	const ids = () => stations.stations.map((station) => station.id);
	const station = (id: string) =>
		stations.stations.find((candidate) => candidate.id === id);
	return { server, client, update, changed, sent, ids, station };
};

const textOf = (result: CallToolResult) =>
	result.content.map((block) => (block.type === "text" ? block.text : ""))[0];

describe("registerRadioStationTools / radio_list", () => {
	it("returns the stations in order without resolved stream URLs", async () => {
		const { server } = setup();

		const result = await server.call("radio_list");

		expect(parseToolJson(result)).toStrictEqual({
			stations: [
				{ id: "a", name: "A", url: "http://a.example.com/" },
				{ id: "b", name: "B", url: "http://b.example.com/" },
			],
		});
	});
});

describe("registerRadioStationTools / mutations", () => {
	it("radio_add returns the created station and notifies clients", async () => {
		const { server, changed, ids } = setup();

		const result = await server.call("radio_add", {
			name: " C ",
			url: "http://c.example.com",
		});

		expect(parseToolJson(result)).toStrictEqual({
			id: "new-id",
			name: "C",
			url: "http://c.example.com/",
		});
		expect(ids()).toEqual(["a", "b", "new-id"]);
		expect(changed).toHaveBeenCalledOnce();
	});

	it("radio_update stores the new name and normalized URL", async () => {
		const { server, station } = setup();

		await server.call("radio_update", {
			id: "b",
			name: " B2 ",
			url: "HTTP://New.Example.com",
		});

		expect(station("b")).toMatchObject({
			name: "B2",
			url: "http://new.example.com/",
		});
	});

	it.each([
		[
			"radio_update",
			{ id: "b", name: "B2", url: "http://b.example.com/" },
			["a", "b"],
		],
		["radio_remove", { id: "a" }, ["b"]],
		["radio_move", { id: "a", to_index: 9 }, ["b", "a"]],
	])("%s saves and notifies clients", async (tool, args, expected) => {
		const { server, update, changed, ids } = setup();

		const result = await server.call(tool, args);

		expect(result.isError).toBeUndefined();
		expect(ids()).toEqual(expected);
		expect(update).toHaveBeenCalledOnce();
		expect(changed).toHaveBeenCalledOnce();
	});

	it.each([
		["radio_add", { name: "", url: "http://c.example.com/" }, "Name is"],
		["radio_add", { name: "C", url: "ftp://c" }, "URL must be"],
		["radio_add", { name: "C", url: "http://a.example.com/" }, "already"],
		["radio_update", { id: "a", name: "A", url: "nope" }, "URL must be"],
		[
			"radio_update",
			{ id: "x", name: "X", url: "http://x.example.com/" },
			"Radio station not found: x",
		],
		["radio_remove", { id: "x" }, "Radio station not found: x"],
		["radio_move", { id: "x", to_index: 0 }, "Radio station not found: x"],
	])("%s rejects %j", async (tool, args, message) => {
		const { server, update, changed } = setup();

		const result = await server.call(tool, args);

		expect(result.isError).toBe(true);
		expect(textOf(result)).toContain(message);
		expect(update).not.toHaveBeenCalled();
		expect(changed).not.toHaveBeenCalled();
	});

	it("radio_move rejects a negative or fractional index in its schema", () => {
		const { server } = setup();
		const schema = server.tools.get("radio_move")?.config.inputSchema as {
			safeParse: (v: unknown) => { success: boolean };
		};

		expect(schema.safeParse({ id: "a", to_index: 0 }).success).toBe(true);
		expect(schema.safeParse({ id: "a", to_index: -1 }).success).toBe(false);
		expect(schema.safeParse({ id: "a", to_index: 0.5 }).success).toBe(false);
	});
});

describe.each([
	["radio_enqueue", ["addid"]],
	["radio_play", ["addid", "play"]],
])("registerRadioStationTools / %s", (tool, commands) => {
	it("targets the default profile when none is given", async () => {
		const { server, sent } = setup();

		const result = await server.call(tool, { id: "a" });

		expect(result.isError).toBeUndefined();
		expect(sent().map((req) => req.command.case)).toEqual(commands);
		expect(sent().every((req) => req.profile?.name === "main")).toBe(true);
	});

	it("targets the named profile", async () => {
		const { server, sent } = setup();

		await server.call(tool, { id: "a", profile: "other" });

		expect(sent().every((req) => req.profile?.name === "other")).toBe(true);
	});

	it.each([
		[{ id: "x" }, "Radio station not found: x"],
		[{ id: "a", profile: "x" }, 'No MPD profile named "x"'],
	])("rejects %j without touching MPD", async (args, message) => {
		const { server, sent } = setup();

		const result = await server.call(tool, args);

		expect(result.isError).toBe(true);
		expect(textOf(result)).toContain(message);
		expect(sent()).toEqual([]);
	});
	it("fails without a default profile when none is given", async () => {
		const { server, sent } = setup({
			profileState: create(MpdProfileStateSchema, {
				profiles: [{ name: "main" }],
			}),
		});

		const result = await server.call(tool, { id: "a" });

		expect(result.isError).toBe(true);
		expect(textOf(result)).toContain("No default MPD profile");
		expect(sent()).toEqual([]);
	});

	it("reports an MPD failure with its message", async () => {
		const { server, client } = setup();
		vi.mocked(client.execute).mockRejectedValue(new Error("MPD is down"));

		const result = await server.call(tool, { id: "a" });

		expect(result.isError).toBe(true);
		expect(textOf(result)).toBe("MPD is down");
	});
});
