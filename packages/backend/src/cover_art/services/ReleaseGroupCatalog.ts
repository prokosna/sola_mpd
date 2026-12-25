import type { AlbumName } from "../types/coverArt.js";

export interface ReleaseGroupCatalog {
	/**
	 * The MBIDs of the release groups that are certainly this album, best first.
	 * Rejects when it cannot tell.
	 */
	findReleaseGroupIds: (
		album: AlbumName,
		options?: { isStillWanted?: () => boolean },
	) => Promise<string[]>;
}
