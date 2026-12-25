import { create } from "@bufbuild/protobuf";
import {
	AdvancedSearchCommand_SimilarityType,
	AdvancedSearchCommand_TextToMusicType,
	AdvancedSearchRequestSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import {
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { AdvancedSearchApi } from "../services/AdvancedSearchApi.js";
import {
	executeAdvancedSearchRequestUseCase,
	fetchSongs,
} from "./advancedSearchUseCases.js";

const createProfile = () => {
	return create(MpdProfileSchema, {
		name: "default",
		host: "localhost",
		port: 6600,
		password: "",
	});
};

const createAdvancedSearchApi = (
	overrides?: Partial<AdvancedSearchApi>,
): AdvancedSearchApi => {
	return {
		fetchStats: vi.fn(),
		searchTextToMusic: vi.fn(),
		searchSimilarSongs: vi.fn(),
		scanLibrary: vi.fn(),
		analyze: vi.fn(),
		...overrides,
	};
};

const createMpdClient = (overrides?: Partial<MpdClient>): MpdClient => {
	return {
		execute: vi.fn(),
		executeBulk: vi.fn(),
		subscribe: vi.fn(),
		unsubscribe: vi.fn(),
		listPlaylistEntries: vi.fn(),
		readEmbeddedPicture: vi.fn(),
		readFolderPicture: vi.fn(),
		readSongTags: vi.fn(),
		...overrides,
	};
};

describe("advancedSearchUseCases", () => {
	it("textToMusicSearch orchestrates API search and MPD playlist fetching", async () => {
		const song = create(SongSchema, {
			path: "music/song.mp3",
		});
		const advancedSearchApi = createAdvancedSearchApi({
			searchTextToMusic: vi.fn().mockResolvedValue({
				kind: "songs",
				filePaths: ["music/song.mp3"],
			}),
		});
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn<(request: unknown) => Promise<MpdResponse>>()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: {
							case: "listplaylistinfo",
							value: {
								songs: [song],
							},
						},
					}),
				)
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: {
							case: "rm",
							value: {},
						},
					}),
				),
		});

		const request = create(AdvancedSearchRequestSchema, {
			config: {
				endpoint: "http://localhost:3001",
				limit: 5,
			},
			command: {
				case: "textToMusicSearch",
				value: {
					profile: createProfile(),
					query: "lofi",
					textToMusicType: AdvancedSearchCommand_TextToMusicType.CLAP,
				},
			},
		});

		const result = await executeAdvancedSearchRequestUseCase(
			request,
			advancedSearchApi,
			mpdClient,
		);

		expect(advancedSearchApi.searchTextToMusic).toHaveBeenCalledTimes(1);
		expect(mpdClient.executeBulk).toHaveBeenCalledTimes(1);
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
		expect(result.command.case).toBe("textToMusicSearch");
		if (result.command.case !== "textToMusicSearch") {
			throw new Error("Unexpected command case");
		}
		expect(result.command.value.songList?.songs).toHaveLength(1);
	});

	it("textToMusicSearch returns error response on error result", async () => {
		const advancedSearchApi = createAdvancedSearchApi({
			searchTextToMusic: vi.fn().mockResolvedValue({
				kind: "error",
				message: "not ready",
			}),
		});
		const mpdClient = createMpdClient();
		const request = create(AdvancedSearchRequestSchema, {
			config: { endpoint: "http://localhost:3001" },
			command: {
				case: "textToMusicSearch",
				value: {
					profile: createProfile(),
					query: "lofi",
					textToMusicType: AdvancedSearchCommand_TextToMusicType.CLAP,
				},
			},
		});

		const result = await executeAdvancedSearchRequestUseCase(
			request,
			advancedSearchApi,
			mpdClient,
		);

		expect(result.command.case).toBe("error");
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("similaritySearch returns error response on not-found result", async () => {
		const advancedSearchApi = createAdvancedSearchApi({
			searchSimilarSongs: vi.fn().mockResolvedValue({
				kind: "error",
				message: "song not found",
			}),
		});
		const mpdClient = createMpdClient();
		const request = create(AdvancedSearchRequestSchema, {
			config: {
				endpoint: "http://localhost:3001",
			},
			command: {
				case: "similaritySearch",
				value: {
					profile: createProfile(),
					song: create(SongSchema, { path: "music/song.mp3" }),
					similarityType: AdvancedSearchCommand_SimilarityType.MUQ,
				},
			},
		});

		const result = await executeAdvancedSearchRequestUseCase(
			request,
			advancedSearchApi,
			mpdClient,
		);

		expect(result.command.case).toBe("error");
		expect(mpdClient.executeBulk).not.toHaveBeenCalled();
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("returns endpoint error when config endpoint is missing", async () => {
		const advancedSearchApi = createAdvancedSearchApi();
		const mpdClient = createMpdClient();
		const request = create(AdvancedSearchRequestSchema, {
			command: {
				case: "stats",
				value: {},
			},
		});

		const result = await executeAdvancedSearchRequestUseCase(
			request,
			advancedSearchApi,
			mpdClient,
		);

		expect(result.command.case).toBe("error");
		expect(advancedSearchApi.fetchStats).not.toHaveBeenCalled();
	});
});

describe("fetchSongs", () => {
	it("creates temp playlist, fetches songs, and cleans up", async () => {
		const song = create(SongSchema, { path: "music/song.mp3" });
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: {
							case: "listplaylistinfo",
							value: { songs: [song] },
						},
					}),
				)
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(1);
		expect(result[0].path).toBe("music/song.mp3");
		expect(mpdClient.executeBulk).toHaveBeenCalledTimes(1);
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
	});

	it("returns empty array when response has unexpected command case", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				)
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(0);
	});

	it("returns empty array without MPD calls for empty file paths", async () => {
		const mpdClient = createMpdClient();

		const result = await fetchSongs(createProfile(), [], mpdClient);

		expect(result).toEqual([]);
		expect(mpdClient.executeBulk).not.toHaveBeenCalled();
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("removes the temp playlist and rethrows when listplaylistinfo fails", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockRejectedValueOnce(new Error("list failed"))
				.mockResolvedValueOnce(
					create(MpdResponseSchema, { command: { case: "rm", value: {} } }),
				),
		});

		await expect(
			fetchSongs(createProfile(), ["music/song.mp3"], mpdClient),
		).rejects.toThrow("list failed");

		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
		expect(vi.mocked(mpdClient.execute).mock.calls[1][0].command.case).toBe(
			"rm",
		);
	});

	it("removes the temp playlist when executeBulk fails", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockRejectedValue(new Error("add failed")),
			execute: vi
				.fn()
				.mockResolvedValue(
					create(MpdResponseSchema, { command: { case: "rm", value: {} } }),
				),
		});

		await expect(
			fetchSongs(createProfile(), ["music/song.mp3"], mpdClient),
		).rejects.toThrow("add failed");

		expect(mpdClient.execute).toHaveBeenCalledTimes(1);
	});

	it("returns songs and logs when only the cleanup fails", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const song = create(SongSchema, { path: "music/song.mp3" });
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "listplaylistinfo", value: { songs: [song] } },
					}),
				)
				.mockRejectedValueOnce(new Error("rm failed")),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(1);
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});
