import type { AlbumRef, CoverArt } from "../types/coverArt.js";

/** Covers of published albums, looked up by ID. */
export interface AlbumCoverSource {
	/** Resolves undefined when the album has no cover; rejects when it cannot tell. */
	findFrontCover: (
		album: AlbumRef,
		options?: { isStillWanted?: () => boolean },
	) => Promise<CoverArt | undefined>;
}
