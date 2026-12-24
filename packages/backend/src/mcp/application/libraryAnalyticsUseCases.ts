import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { LibraryGroupableTag } from "../functions/tagNameToMetadataTag.js";
import type {
	LibraryAggregated,
	LibraryAggregationRow,
	LibraryArtistSummary,
	LibraryDecadeRow,
	LibraryFormatRow,
	LibraryIndex,
	LibraryRecentlyAddedRow,
} from "../services/LibraryIndex.js";
import type { LibraryIndexRegistry } from "../services/LibraryIndexRegistry.js";
import { resolveCurrentMpdProfile } from "./currentMpdProfile.js";
import { ensureLibraryIndexUseCase } from "./libraryIndexUseCases.js";

type AnalyticsDeps = {
	mpdClient: MpdClient;
	libraryIndexRegistry: LibraryIndexRegistry;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	profileName?: string;
};

async function refreshIndex(input: AnalyticsDeps): Promise<LibraryIndex> {
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const { index } = await ensureLibraryIndexUseCase({
		profile,
		activeProfiles: input.mpdProfileStateRepository.get().profiles,
		mpdClient: input.mpdClient,
		libraryIndexRegistry: input.libraryIndexRegistry,
	});
	return index;
}

export async function getTopByTagUseCase(
	input: {
		tag: LibraryGroupableTag;
		by: "count" | "duration";
		limit: number;
	} & AnalyticsDeps,
): Promise<LibraryAggregated<LibraryAggregationRow>> {
	const index = await refreshIndex(input);
	return index.topByTag(input.tag, input.by, input.limit);
}

export async function getTagBreakdownUseCase(
	input: { tag: LibraryGroupableTag; limit?: number } & AnalyticsDeps,
): Promise<LibraryAggregated<LibraryAggregationRow>> {
	const index = await refreshIndex(input);
	return index.breakdown(input.tag, input.limit);
}

export async function getFormatDistributionUseCase(
	input: AnalyticsDeps,
): Promise<LibraryAggregated<LibraryFormatRow>> {
	const index = await refreshIndex(input);
	return index.formatDistribution();
}

export async function getDecadeBreakdownUseCase(
	input: AnalyticsDeps,
): Promise<LibraryAggregated<LibraryDecadeRow>> {
	const index = await refreshIndex(input);
	return index.decadeBreakdown();
}

export async function getRecentlyAddedByArtistUseCase(
	input: { limit: number; sinceDays?: number } & AnalyticsDeps,
): Promise<LibraryAggregated<LibraryRecentlyAddedRow>> {
	const index = await refreshIndex(input);
	const since =
		input.sinceDays !== undefined
			? new Date(Date.now() - input.sinceDays * 24 * 3600 * 1000)
			: undefined;
	return index.recentlyAddedByArtist({
		limit: input.limit,
		since,
	});
}

export type ArtistSummaryResult =
	| { found: true; summary: LibraryArtistSummary }
	| { found: false; suggestions: string[] };

export async function getArtistSummaryUseCase(
	input: { name: string } & AnalyticsDeps,
): Promise<ArtistSummaryResult> {
	const index = await refreshIndex(input);
	const summary = index.artistSummary(input.name);
	if (summary === undefined) {
		return {
			found: false,
			suggestions: index.findArtistCandidates(input.name, 10),
		};
	}
	return { found: true, summary };
}
