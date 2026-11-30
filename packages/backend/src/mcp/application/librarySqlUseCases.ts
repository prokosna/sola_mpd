import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { validateSelectSql } from "../functions/validateSelectSql.js";
import type {
	LibraryIndex,
	LibraryIndexStats,
	LibrarySqlResult,
} from "../services/LibraryIndex.js";
import type { LibraryIndexRegistry } from "../services/LibraryIndexRegistry.js";
import { resolveCurrentMpdProfile } from "./currentMpdProfile.js";
import { ensureLibraryIndexUseCase } from "./libraryIndexUseCases.js";

type SqlDeps = {
	mpdClient: MpdClient;
	libraryIndexRegistry: LibraryIndexRegistry;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	profileName?: string;
};

async function refreshIndex(input: SqlDeps): Promise<LibraryIndex> {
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

export function describeLibraryIndexUseCase(input: {
	libraryIndexRegistry: LibraryIndexRegistry;
}): { sql_schema: string; notes: string } {
	return input.libraryIndexRegistry.describe();
}

export async function queryLibrarySqlUseCase(
	input: { sql: string; params: unknown[]; rowLimit: number } & SqlDeps,
): Promise<LibrarySqlResult> {
	validateSelectSql(input.sql);
	const index = await refreshIndex(input);
	return index.querySql(input.sql, input.params, input.rowLimit);
}

export async function getLibraryIndexStatsUseCase(
	input: SqlDeps,
): Promise<LibraryIndexStats> {
	const index = await refreshIndex(input);
	return index.stats();
}
