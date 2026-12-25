import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

export type CoverArt = {
	data: Uint8Array;
	mimeType: string;
};

export type CoverArtQuery = {
	profile: MpdProfile;
	path: string;
};

export type CoverArtOrigin = "local" | "web";

export type CoverArtLookup = {
	/** Present together with `origin`. */
	coverArt?: CoverArt;
	origin?: CoverArtOrigin;
	/** False when the caller expected a different policy, or named none. */
	isPolicyCurrent: boolean;
};

/** A MusicBrainz release or release group, by its MBID. */
export type AlbumRef = {
	kind: "release" | "release-group";
	id: string;
};

/** What a song's tags say about its album. */
export type AlbumIdentity = {
	releaseId?: string;
	releaseGroupId?: string;
	album?: string;
	artists: string[];
};

/** An album known by name only. */
export type AlbumName = {
	album: string;
	artists: string[];
};

export type ReleaseGroupSearchResult = {
	id: string;
	title: string;
	primaryType?: string;
	secondaryTypes: string[];
	/** The artist credit as printed, join phrases included. */
	creditPhrase: string;
	creditNames: string[];
};
