import type { AlbumIdentity } from "../types/coverArt.js";

const MBID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isMbid(value: string): boolean {
	return MBID_RE.test(value);
}

export function toAlbumIdentity(tags: Record<string, string[]>): AlbumIdentity {
	const byName = new Map(
		Object.entries(tags).map(([name, values]) => [
			name.toLowerCase(),
			values.map((value) => value.trim()).filter((value) => value !== ""),
		]),
	);
	const values = (name: string) => byName.get(name.toLowerCase()) ?? [];
	const mbid = (name: string) => values(name).find(isMbid)?.toLowerCase();
	const albumArtists = values("AlbumArtist");
	return {
		releaseId: mbid("MUSICBRAINZ_ALBUMID"),
		releaseGroupId: mbid("MUSICBRAINZ_RELEASEGROUPID"),
		album: values("Album")[0],
		artists: albumArtists.length > 0 ? albumArtists : values("Artist"),
	};
}
