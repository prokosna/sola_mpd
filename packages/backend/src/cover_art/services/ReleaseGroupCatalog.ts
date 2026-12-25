import type { AlbumName } from "../types/coverArt.js";

export interface ReleaseGroupCatalog {
	/**
	 * The MBIDs of the release groups that are certainly this album, best first.
	 * `contact` identifies the user to the catalog. Rejects when it cannot tell.
	 */
	findReleaseGroupIds: (
		album: AlbumName,
		contact: string,
		options?: { isStillWanted?: () => boolean },
	) => Promise<string[]>;
}
