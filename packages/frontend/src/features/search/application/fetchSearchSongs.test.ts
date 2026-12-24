import { create } from "@bufbuild/protobuf";
import {
	type MpdRequest,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SearchSchema } from "@sola_mpd/shared/src/models/search_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MpdClient } from "../../mpd";
import { getDefaultSearch } from "../functions/search";
import { fetchSearchSongs } from "./fetchSearchSongs";

const profile = create(MpdProfileSchema, { name: "test" });

describe("fetchSearchSongs", () => {
	it("sends nothing for a search without conditions", async () => {
		const client = { command: vi.fn() } as unknown as MpdClient;

		await expect(
			fetchSearchSongs(client, profile, create(SearchSchema), true),
		).resolves.toEqual([]);
		expect(client.command).not.toHaveBeenCalled();
	});

	it("returns the songs matched by MPD", async () => {
		const client = {
			command: vi.fn(async (_req: MpdRequest) =>
				create(MpdResponseSchema, {
					command: {
						case: "search",
						value: { songs: [create(SongSchema, { path: "a" })] },
					},
				}),
			),
		} as unknown as MpdClient;

		const songs = await fetchSearchSongs(
			client,
			profile,
			getDefaultSearch(),
			true,
		);

		expect(songs.map((song) => song.path)).toEqual(["a"]);
	});

	it("throws on a mismatched response", async () => {
		const client = {
			command: vi.fn().mockResolvedValue(
				create(MpdResponseSchema, {
					command: { case: "listAllSongs", value: {} },
				}),
			),
		} as unknown as MpdClient;

		await expect(
			fetchSearchSongs(client, profile, getDefaultSearch(), true),
		).rejects.toThrow("Invalid MPD response");
	});
});
