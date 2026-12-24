import { create } from "@bufbuild/protobuf";
import {
	AdvancedSearchCommand_SimilarityType,
	AdvancedSearchResponseSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	SongListSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { AdvancedSearchClient } from "../services/AdvancedSearchClient";
import { searchSimilarSongs } from "./searchSimilarSongs";

function createMockClient(
	response: Awaited<ReturnType<AdvancedSearchClient["command"]>>,
): AdvancedSearchClient {
	return {
		command: vi.fn().mockResolvedValue(response),
	};
}

const profile = create(MpdProfileSchema, {
	name: "test",
	host: "localhost",
	port: 6600,
});

const endpoint = "http://localhost:8080";

const targetSong = create(SongSchema, { path: "/target.mp3" });

describe("searchSimilarSongs", () => {
	it("should return songs on valid response", async () => {
		const songs = [
			create(SongSchema, { path: "/a.mp3" }),
			create(SongSchema, { path: "/b.mp3" }),
		];
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: {
					case: "similaritySearch",
					value: {
						songList: create(SongListSchema, { songs }),
					},
				},
			}),
		);

		const result = await searchSimilarSongs(
			profile,
			endpoint,
			client,
			targetSong,
			10,
			AdvancedSearchCommand_SimilarityType.MUQ,
		);
		expect(result.kind).toBe("songs");
		if (result.kind !== "songs") {
			throw new Error("Unexpected result");
		}
		expect(result.songs).toHaveLength(2);
		expect(result.songs[0].path).toBe("/a.mp3");
	});

	it("should return empty array when songList is undefined", async () => {
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: {
					case: "similaritySearch",
					value: {},
				},
			}),
		);

		const result = await searchSimilarSongs(
			profile,
			endpoint,
			client,
			targetSong,
			10,
			AdvancedSearchCommand_SimilarityType.MUQ,
		);
		expect(result).toEqual({ kind: "songs", songs: [] });
	});

	it("should return a typed error on error response", async () => {
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: { case: "error", value: "not ready" },
			}),
		);

		const result = await searchSimilarSongs(
			profile,
			endpoint,
			client,
			targetSong,
			10,
			AdvancedSearchCommand_SimilarityType.MUQ,
		);
		expect(result).toEqual({ kind: "error", message: "not ready" });
	});

	it("should throw on invalid response type", async () => {
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: { case: undefined, value: undefined },
			}),
		);

		await expect(
			searchSimilarSongs(
				profile,
				endpoint,
				client,
				targetSong,
				10,
				AdvancedSearchCommand_SimilarityType.MUQ,
			),
		).rejects.toThrow("Invalid AdvancedSearch response");
	});
});
