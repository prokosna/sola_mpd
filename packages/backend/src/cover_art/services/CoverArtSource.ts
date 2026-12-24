import type { CoverArt, CoverArtQuery } from "../types/coverArt.js";

export interface CoverArtSource {
	/** Resolves undefined when the source has no cover; rejects when it cannot tell. */
	find: (query: CoverArtQuery) => Promise<CoverArt | undefined>;
}
