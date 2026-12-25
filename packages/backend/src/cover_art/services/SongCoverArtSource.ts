import type { CoverArt, CoverArtQuery } from "../types/coverArt.js";

/** The cover that comes with the song itself, from the music library. */
export interface SongCoverArtSource {
	/** Resolves undefined when the song has no cover; rejects when it cannot tell. */
	find: (query: CoverArtQuery) => Promise<CoverArt | undefined>;
}
