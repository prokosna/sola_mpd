import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MpdClient } from "../../mpd";
import { replaceQueueWithSongs } from "./replaceQueueWithSongs";

const profile = create(MpdProfileSchema, { name: "test" });
const songs = [
	create(SongSchema, { path: "a" }),
	create(SongSchema, { path: "b" }),
];

describe("replaceQueueWithSongs", () => {
	it("sends the commands as one bulk", async () => {
		const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
		const mpdClient = { commandBulk } as unknown as MpdClient;

		await replaceQueueWithSongs(mpdClient, songs, profile);

		expect(commandBulk).toHaveBeenCalledOnce();
		expect(
			commandBulk.mock.calls[0]?.[0].map((req) => req.command.case),
		).toEqual(["clear", "add", "add"]);
	});

	it("propagates an MPD failure", async () => {
		const mpdClient = {
			commandBulk: vi.fn().mockRejectedValue(new Error("ACK")),
		} as unknown as MpdClient;

		await expect(
			replaceQueueWithSongs(mpdClient, songs, profile),
		).rejects.toThrow("ACK");
	});
});
