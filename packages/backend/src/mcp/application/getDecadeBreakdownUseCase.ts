import type {
	LibraryAggregated,
	LibraryDecadeRow,
} from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function getDecadeBreakdownUseCase(
	input: LibraryIndexDeps,
): Promise<LibraryAggregated<LibraryDecadeRow>> {
	const index = await refreshIndex(input);
	return index.decadeBreakdown();
}
