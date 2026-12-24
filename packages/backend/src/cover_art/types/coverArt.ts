import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

export type CoverArt = {
	data: Uint8Array;
	mimeType: string;
};

export type CoverArtQuery = {
	profile: MpdProfile;
	path: string;
};
