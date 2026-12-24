import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

export type CoverArt = {
	data: Uint8Array;
	mimeType: string;
};

export type CoverArtQuery = {
	profile: MpdProfile;
	path: string;
};

export type CoverArtSourceKind = "local" | "web";

export type CoverArtLookup = {
	coverArt?: CoverArt;
	/** False when the caller expected a different policy, or named none. */
	isPolicyCurrent: boolean;
};
