import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd";
import { fetchPlaylists } from "./fetchPlaylists";

function createMockMpdClient(
	response?: Awaited<ReturnType<MpdClient["command"]>>,
): MpdClient {
	return {
		command: vi.fn().mockResolvedValue(response),
		commandBulk: vi.fn().mockResolvedValue(undefined),
	};
}

const profile = create(MpdProfileSchema, {
	name: "test",
	host: "localhost",
	port: 6600,
});

describe("fetchPlaylists", () => {
	it("should return playlists on valid response", async () => {
		const playlists = [create(PlaylistSchema, { name: "Test" })];
		const client = createMockMpdClient(
			create(MpdResponseSchema, {
				command: { case: "listplaylists", value: { playlists } },
			}),
		);

		const result = await fetchPlaylists(client, profile);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("Test");
	});

	it("should throw on invalid response type", async () => {
		const client = createMockMpdClient(
			create(MpdResponseSchema, {
				command: { case: undefined, value: undefined },
			}),
		);

		await expect(fetchPlaylists(client, profile)).rejects.toThrow(
			"Invalid MPD response",
		);
	});
});
