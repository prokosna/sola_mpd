import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MpdClient } from "../../mpd";
import {
	addRadioStationToQueue,
	playRadioStation,
} from "./radioStationCommand";

const profile = create(MpdProfileSchema, { name: "p" });
const stream = create(RadioStationSchema, { url: "http://example.com/live" });
const playlist = create(RadioStationSchema, {
	url: "http://example.com/a.pls",
});

const createClient = () => {
	const command = vi.fn<MpdClient["command"]>(async (req) => {
		if (req.command.case === "addid") {
			return create(MpdResponseSchema, {
				command: { case: "addid", value: { id: "7" } },
			});
		}
		return create(MpdResponseSchema, {
			command: {
				case: "status",
				value: { status: { playQueueLength: 3 } },
			},
		});
	});
	const client: MpdClient = { command, commandBulk: vi.fn() };
	const sent = () =>
		command.mock.calls.map(([req]) => ({
			case: req.command.case,
			value: req.command.value,
		}));
	return { client, sent };
};

describe("playRadioStation", () => {
	it("plays a plain stream by the id MPD returned", async () => {
		const { client, sent } = createClient();
		await playRadioStation(client, profile, stream);
		expect(sent()).toMatchObject([
			{ case: "addid", value: { uri: stream.url } },
			{ case: "play", value: { target: { case: "id", value: "7" } } },
		]);
	});

	it("loads a playlist URL and plays its first appended entry", async () => {
		const { client, sent } = createClient();
		await playRadioStation(client, profile, playlist);
		expect(sent()).toMatchObject([
			{ case: "status" },
			{ case: "load", value: { name: playlist.url } },
			{ case: "play", value: { target: { case: "pos", value: "3" } } },
		]);
	});
});

describe("addRadioStationToQueue", () => {
	it.each([
		["add", stream, { uri: stream.url }],
		["load", playlist, { name: playlist.url }],
	])("uses %s", async (name, station, value) => {
		const { client, sent } = createClient();
		await addRadioStationToQueue(client, profile, station);
		expect(sent()).toMatchObject([{ case: name, value }]);
	});
});
