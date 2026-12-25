import type {
	LibraryAggregated,
	LibraryRecentlyAddedRow,
} from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function getRecentlyAddedByArtistUseCase(
	input: { limit: number; sinceDays?: number } & LibraryIndexDeps,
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
