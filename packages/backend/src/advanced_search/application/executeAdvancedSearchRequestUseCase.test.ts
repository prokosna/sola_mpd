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
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { WorkspaceSettingsReader } from "../../workspace_settings/repositories/WorkspaceSettingsRepository.js";
import type { AdvancedSearchApi } from "../services/AdvancedSearchApi.js";
import { executeAdvancedSearchRequestUseCase } from "./executeAdvancedSearchRequestUseCase.js";
import { createMpdClient, createProfile } from "./testHelpers.js";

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

const createWorkspaceSettings = (
	endpoint?: string,
): WorkspaceSettingsReader => ({
	get: () =>
		create(WorkspaceSettingsSchema, {
			advancedSearch: endpoint === undefined ? undefined : { endpoint },
		}),
});

describe("executeAdvancedSearchRequestUseCase", () => {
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
			createWorkspaceSettings("http://localhost:3001"),
		);

		expect(advancedSearchApi.searchTextToMusic).toHaveBeenCalledWith({
			endpoint: "http://localhost:3001",
			query: "lofi",
			textToMusicType: AdvancedSearchCommand_TextToMusicType.CLAP,
			limit: 5,
		});
		expect(mpdClient.executeBulk).toHaveBeenCalledTimes(1);
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
		expect(result.command.case).toBe("textToMusicSearch");
		if (result.command.case !== "textToMusicSearch") {
			throw new Error("Unexpected command case");
		}
		expect(result.command.value.songList?.songs).toHaveLength(1);
	});

	it("ignores client-supplied req.config.endpoint and uses workspaceSettings", async () => {
		const advancedSearchApi = createAdvancedSearchApi({
			fetchStats: vi.fn().mockResolvedValue({}),
		});
		const mpdClient = createMpdClient();
		const request = create(AdvancedSearchRequestSchema, {
			config: {
				endpoint: "http://169.254.169.254/latest/meta-data",
			},
			command: {
				case: "stats",
				value: {},
			},
		});

		const result = await executeAdvancedSearchRequestUseCase(
			request,
			advancedSearchApi,
			mpdClient,
			createWorkspaceSettings("http://lainbow.internal:8000"),
		);

		expect(result.command.case).toBe("stats");
		expect(advancedSearchApi.fetchStats).toHaveBeenCalledExactlyOnceWith(
			"http://lainbow.internal:8000",
		);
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
			createWorkspaceSettings("http://localhost:3001"),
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
			createWorkspaceSettings("http://localhost:3001"),
		);

		expect(result.command.case).toBe("error");
		expect(mpdClient.executeBulk).not.toHaveBeenCalled();
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it.each([undefined, ""])(
		"returns error even when req.config.endpoint is set if workspaceSettings endpoint is %j",
		async (endpoint) => {
			const advancedSearchApi = createAdvancedSearchApi();
			const mpdClient = createMpdClient();
			const request = create(AdvancedSearchRequestSchema, {
				config: { endpoint: "http://evil.example.com" },
				command: {
					case: "stats",
					value: {},
				},
			});

			const result = await executeAdvancedSearchRequestUseCase(
				request,
				advancedSearchApi,
				mpdClient,
				createWorkspaceSettings(endpoint),
			);

			expect(result.command).toEqual({
				case: "error",
				value: "Advanced Search endpoint is not configured",
			});
			expect(advancedSearchApi.fetchStats).not.toHaveBeenCalled();
		},
	);
});
