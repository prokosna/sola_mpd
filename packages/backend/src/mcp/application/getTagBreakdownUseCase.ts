import type { LibraryGroupableTag } from "../functions/tagNameToMetadataTag.js";
import type {
	LibraryAggregated,
	LibraryAggregationRow,
} from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function getTagBreakdownUseCase(
	input: { tag: LibraryGroupableTag; limit?: number } & LibraryIndexDeps,
): Promise<LibraryAggregated<LibraryAggregationRow>> {
	const index = await refreshIndex(input);
	return index.breakdown(input.tag, input.limit);
}
