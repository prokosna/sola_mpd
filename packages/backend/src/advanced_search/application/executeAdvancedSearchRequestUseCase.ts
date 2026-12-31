import { create } from "@bufbuild/protobuf";
import { validateAndNormalizeAdvancedSearchEndpoint } from "@sola_mpd/shared/src/functions/advancedSearchEndpoint.js";
import {
	type AdvancedSearchRequest,
	type AdvancedSearchResponse,
	AdvancedSearchResponseSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { WorkspaceSettingsReader } from "../../workspace_settings/repositories/WorkspaceSettingsRepository.js";
import { createErrorResponse } from "../functions/advancedSearchFunctions.js";
import type { AdvancedSearchApi } from "../services/AdvancedSearchApi.js";
import { fetchSongs } from "./fetchSongs.js";

function getConfiguredEndpoint(
	workspaceSettings: WorkspaceSettingsReader,
): string | undefined {
	const rawEndpoint = workspaceSettings.get().advancedSearch?.endpoint;
	if (rawEndpoint === undefined) {
		return undefined;
	}
	const validation = validateAndNormalizeAdvancedSearchEndpoint(rawEndpoint);
	if (!validation.ok || validation.endpoint === "") {
		return undefined;
	}
	return validation.endpoint;
}

export const executeAdvancedSearchRequestUseCase = async (
	req: AdvancedSearchRequest,
	advancedSearchApi: AdvancedSearchApi,
	mpdClient: MpdClient,
	workspaceSettings: WorkspaceSettingsReader,
): Promise<AdvancedSearchResponse> => {
	const commandCase = req.command?.case;
	if (
		commandCase !== "stats" &&
		commandCase !== "textToMusicSearch" &&
		commandCase !== "similaritySearch" &&
		commandCase !== "scanLibrary" &&
		commandCase !== "vacuumLibrary" &&
		commandCase !== "analyze"
	) {
		return createErrorResponse(`Unknown command: ${commandCase}`);
	}

	const endpoint = getConfiguredEndpoint(workspaceSettings);
	if (endpoint === undefined) {
		return createErrorResponse("Advanced Search endpoint is not configured");
	}

	try {
		switch (req.command.case) {
			case "stats": {
				const stats = await advancedSearchApi.fetchStats(endpoint);
				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "stats",
						value: { stats },
					},
				});
			}
			case "textToMusicSearch": {
				if (req.command.value.profile === undefined) {
					throw new Error("Profile is undefined");
				}
				const result = await advancedSearchApi.searchTextToMusic({
					endpoint,
					query: req.command.value.query,
					textToMusicType: req.command.value.textToMusicType,
					limit: req.config?.limit ?? 10,
				});
				if (result.kind === "error") {
					return createErrorResponse(result.message);
				}

				const songs = await fetchSongs(
					req.command.value.profile,
					result.filePaths,
					mpdClient,
				);

				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "textToMusicSearch",
						value: { songList: { songs } },
					},
				});
			}
			case "similaritySearch": {
				if (req.command.value.profile === undefined) {
					throw new Error("Profile is undefined");
				}
				if (req.command.value.song === undefined) {
					throw new Error("Song is undefined");
				}

				const result = await advancedSearchApi.searchSimilarSongs({
					endpoint,
					songPath: req.command.value.song.path,
					similarityType: req.command.value.similarityType,
					limit: req.config?.limit ?? 10,
				});

				if (result.kind === "error") {
					return createErrorResponse(result.message);
				}

				const songs = await fetchSongs(
					req.command.value.profile,
					result.filePaths,
					mpdClient,
				);

				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "similaritySearch",
						value: { songList: { songs } },
					},
				});
			}
			case "scanLibrary": {
				await advancedSearchApi.scanLibrary(endpoint);
				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "scanLibrary",
						value: {},
					},
				});
			}
			case "vacuumLibrary": {
				// Lainbow removes deleted songs while scanning, so a vacuum is a scan.
				await advancedSearchApi.scanLibrary(endpoint);
				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "vacuumLibrary",
						value: {},
					},
				});
			}
			case "analyze": {
				await advancedSearchApi.analyze(endpoint);
				return create(AdvancedSearchResponseSchema, {
					command: {
						case: "analyze",
						value: {},
					},
				});
			}
		}
	} catch (err) {
		return createErrorResponse(err);
	}
};
