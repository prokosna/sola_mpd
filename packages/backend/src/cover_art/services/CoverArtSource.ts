import type {
	CoverArt,
	CoverArtQuery,
	CoverArtSourceKind,
} from "../types/coverArt.js";

export interface CoverArtSource {
	readonly kind: CoverArtSourceKind;
	/** Resolves undefined when the source has no cover; rejects when it cannot tell. */
	find: (query: CoverArtQuery) => Promise<CoverArt | undefined>;
}
