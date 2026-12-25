import type { AlbumIdentity, AlbumName, AlbumRef } from "../types/coverArt.js";
import { isSearchableAlbum } from "./releaseGroupSearch.js";

const HOUR_MS = 60 * 60 * 1000;
const FOUND_MAX_AGE_MS = 7 * 24 * HOUR_MS;
const MISSING_MAX_AGE_MS = 24 * HOUR_MS;

export function webLookupMaxAgeMs(found: boolean): number {
	return found ? FOUND_MAX_AGE_MS : MISSING_MAX_AGE_MS;
}

/** The albums the tags name by ID, the exact release first. */
export function taggedAlbumRefs(identity: AlbumIdentity): AlbumRef[] {
	const { releaseId, releaseGroupId } = identity;
	const refs: AlbumRef[] = [];
	if (releaseId !== undefined) {
		refs.push({ kind: "release", id: releaseId });
	}
	if (releaseGroupId !== undefined) {
		refs.push({ kind: "release-group", id: releaseGroupId });
	}
	return refs;
}

/** What may be searched by name; undefined when the tags do not allow it. */
export function searchableAlbumName({
	album,
	artists,
}: AlbumIdentity): AlbumName | undefined {
	const name = { album: album ?? "", artists };
	return isSearchableAlbum(name) ? name : undefined;
}

export function albumRefKey({ kind, id }: AlbumRef): string {
	return `${kind}/${id}`;
}

export function albumNameKey({ album, artists }: AlbumName): string {
	return JSON.stringify([album, artists]);
}
