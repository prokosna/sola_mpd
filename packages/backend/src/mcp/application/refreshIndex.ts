import type { LibraryIndex } from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { ensureLibraryIndexUseCase } from "./ensureLibraryIndexUseCase.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function refreshIndex(
	input: LibraryIndexDeps,
): Promise<LibraryIndex> {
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
