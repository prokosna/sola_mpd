import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MpdClient } from "../services/MpdClient";
import { addUriAndPlay } from "./mpdQueueCommands";

const profile = create(MpdProfileSchema, {
	name: "test",
	host: "localhost",
	port: 6600,
});

describe("addUriAndPlay", () => {
	it("adds the uri with addid and plays the returned id", async () => {
		const command = vi.fn(async (req: MpdRequest) =>
			create(MpdResponseSchema, {
				command:
					req.command.case === "addid"
						? { case: "addid", value: { id: "42" } }
						: { case: "play", value: {} },
			}),
		);
		const mpdClient = { command } as unknown as MpdClient;

		await addUriAndPlay("/a.mp3", mpdClient, profile);

		expect(command.mock.calls.map(([req]) => req.command)).toMatchObject([
			{ case: "addid", value: { uri: "/a.mp3" } },
			{ case: "play", value: { target: { case: "id", value: "42" } } },
		]);
	});

	it("does not play when the add response is unexpected", async () => {
		const command = vi.fn(async () => create(MpdResponseSchema, {}));
		const mpdClient = { command } as unknown as MpdClient;

		await expect(addUriAndPlay("/a.mp3", mpdClient, profile)).rejects.toThrow(
			"Invalid MPD response",
		);
		expect(command).toHaveBeenCalledTimes(1);
	});
});
