import type { LibraryArtistSummary } from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export type ArtistSummaryResult =
	| { found: true; summary: LibraryArtistSummary }
	| { found: false; suggestions: string[] };

export async function getArtistSummaryUseCase(
	input: { name: string } & LibraryIndexDeps,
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
