import type {
	LibraryAggregated,
	LibraryFormatRow,
} from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function getFormatDistributionUseCase(
	input: LibraryIndexDeps,
): Promise<LibraryAggregated<LibraryFormatRow>> {
	const index = await refreshIndex(input);
	return index.formatDistribution();
}
