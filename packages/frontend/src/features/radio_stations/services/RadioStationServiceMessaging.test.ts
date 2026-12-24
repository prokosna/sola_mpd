import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { SOCKETIO_RADIO_STATION_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	RadioStationRequestSchema,
	RadioStationResponseSchema,
	RadioStationSchema,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MessagingClient } from "../../../lib/messaging/MessagingClient";
import { RadioStationServiceMessaging } from "./RadioStationServiceMessaging";

const station = create(RadioStationSchema, {
	id: "a",
	name: "Station A",
	url: "http://example.com/live",
});

const createClient = (
	result: Parameters<typeof create<typeof RadioStationResponseSchema>>[1] = {
		result: { case: "stations", value: { stations: [station] } },
	},
) => {
	const fetch = vi.fn(
		async (
			_event: string,
			_payload: Uint8Array,
			decode: (data: Uint8Array) => unknown,
		) =>
			decode(
				toBinary(
					RadioStationResponseSchema,
					create(RadioStationResponseSchema, result),
				),
			),
	);
	const client = { fetch } as unknown as MessagingClient;
	const sentCommand = () => {
		const [event, payload] = fetch.mock.calls[0];
		expect(event).toBe(SOCKETIO_RADIO_STATION_COMMAND);
		return fromBinary(RadioStationRequestSchema, payload).command;
	};
	return { service: new RadioStationServiceMessaging(client), sentCommand };
};

const input = { name: "Station A", url: "http://example.com/live" };

describe("RadioStationServiceMessaging", () => {
	it.each([
		["list", (s: RadioStationServiceMessaging) => s.list(), {}],
		["add", (s: RadioStationServiceMessaging) => s.add(input), input],
		[
			"update",
			(s: RadioStationServiceMessaging) => s.update("a", input),
			{ id: "a", ...input },
		],
		["remove", (s: RadioStationServiceMessaging) => s.remove("a"), { id: "a" }],
		[
			"move",
			(s: RadioStationServiceMessaging) => s.move("a", 2),
			{ id: "a", toIndex: 2 },
		],
	])("sends %s and returns the list", async (name, run, value) => {
		const { service, sentCommand } = createClient();
		await expect(run(service)).resolves.toEqual([station]);
		expect(sentCommand()).toMatchObject({ case: name, value });
	});

	it.each([
		["play", (s: RadioStationServiceMessaging) => s.play("a", "p")],
		["enqueue", (s: RadioStationServiceMessaging) => s.enqueue("a", "p")],
	])("sends %s and returns the station", async (name, run) => {
		const { service, sentCommand } = createClient({
			result: { case: "station", value: station },
		});
		await expect(run(service)).resolves.toEqual(station);
		expect(sentCommand()).toMatchObject({
			case: name,
			value: { id: "a", profileName: "p" },
		});
	});

	it("rejects a playback response without a station", async () => {
		const { service } = createClient();
		await expect(service.play("a", "p")).rejects.toThrow(
			"No radio station in the response",
		);
	});

	it("rejects with the backend's message", async () => {
		const { service } = createClient({
			result: { case: "error", value: { message: "URL is invalid." } },
		});
		await expect(service.add(input)).rejects.toThrow("URL is invalid.");
	});

	it("rejects a response without a result", async () => {
		const { service } = createClient({});
		await expect(service.list()).rejects.toThrow("No radio station list");
	});
});
