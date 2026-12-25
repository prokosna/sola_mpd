import type { LibraryIndexStats } from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function getLibraryIndexStatsUseCase(
	input: LibraryIndexDeps,
): Promise<LibraryIndexStats> {
	const index = await refreshIndex(input);
	return index.stats();
}
