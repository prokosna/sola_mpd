import type { CoverArt } from "../types/coverArt.js";

/** An entry without `coverArt` records that the song is known to have none. */
export type CoverArtCacheEntry = {
	coverArt?: CoverArt;
};

export interface CoverArtCache {
	get: (key: string) => CoverArtCacheEntry | undefined;
	set: (key: string, entry: CoverArtCacheEntry) => void;
}
