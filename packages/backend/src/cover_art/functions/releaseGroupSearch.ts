import type { AlbumName, ReleaseGroupSearchResult } from "../types/coverArt.js";
import { isMbid } from "./albumIdentity.js";

const MAX_CANDIDATES = 3;

// Anything unlisted, such as "(Live)", may name a different album.
const EDITION_NOTE_RE =
	/^(?:(?:disc|cd) ?\d+|deluxe(?: edition)?|expanded edition|(?:\d{4} )?remaster(?:ed)?(?: \d{4})?|bonus tracks?(?: version)?)$/i;
const TRAILING_BRACKET_RE =
	/^(.*\S)\s*(?:[(\uff08]([^()\uff08\uff09]*)[)\uff09]|[[\uff3b]([^[\]\uff3b\uff3d]*)[\]\uff3d])\s*$/;

const VARIOUS_ARTISTS = ["various artists", "various", "va", "v.a."];

// Combining marks stay: dropping them changes Japanese and Korean words.
function fold(text: string): string {
	return text
		.normalize("NFKC")
		.replace(/[\u2018\u2019\u201a\u201b\u2032]/g, "'")
		.replace(/[\u201c\u201d\u201e\u201f]/g, '"')
		.replace(/[\u2010-\u2015\u2212]/g, "-")
		.replace(/\u2026/g, "...")
		.replace(/\u301c/g, "~")
		.toLowerCase()
		.replace(/\s+/g, " ")
		.trim();
}

/** The title without one trailing edition or disc note, if it has one. */
export function stripEditionNote(title: string): string | undefined {
	const match = TRAILING_BRACKET_RE.exec(title);
	const note = match?.[2] ?? match?.[3];
	return note !== undefined && EDITION_NOTE_RE.test(fold(note))
		? match?.[1]
		: undefined;
}

export function isSearchableAlbum({ album, artists }: AlbumName): boolean {
	return (
		album !== "" &&
		artists.length > 0 &&
		!artists.some((artist) => VARIOUS_ARTISTS.includes(fold(artist)))
	);
}

const escapeLucene = (text: string) =>
	text.replace(/[+\-!(){}[\]^"~*?:\\/&|]/g, "\\$&");

export function buildReleaseGroupQuery({ album, artists }: AlbumName): string {
	// A phrase also matches longer titles, so the shorter one finds both.
	const title = stripEditionNote(album) ?? album;
	return [
		`releasegroup:"${escapeLucene(title)}"`,
		...artists.map((artist) => `artist:"${escapeLucene(artist)}"`),
	].join(" AND ");
}

const asRecord = (value: unknown): Record<string, unknown> =>
	typeof value === "object" && value !== null
		? (value as Record<string, unknown>)
		: {};

const asString = (value: unknown): string | undefined =>
	typeof value === "string" ? value : undefined;

function parseResult(value: unknown): ReleaseGroupSearchResult | undefined {
	const group = asRecord(value);
	const id = asString(group.id);
	const title = asString(group.title);
	const credits = group["artist-credit"];
	if (
		id === undefined ||
		!isMbid(id) ||
		title === undefined ||
		!Array.isArray(credits)
	) {
		return undefined;
	}
	const names = credits.map((credit) => asString(asRecord(credit).name));
	if (names.length === 0 || names.includes(undefined)) {
		return undefined;
	}
	const secondaryTypes = group["secondary-types"];
	return {
		id,
		title,
		primaryType: asString(group["primary-type"]),
		secondaryTypes: Array.isArray(secondaryTypes)
			? secondaryTypes.map(String)
			: [],
		creditPhrase: credits
			.map(
				(credit, i) =>
					`${names[i]}${asString(asRecord(credit).joinphrase) ?? ""}`,
			)
			.join(""),
		creditNames: names as string[],
	};
}

/** Undefined when the body is not a release group search response. */
export function parseReleaseGroupSearch(
	body: unknown,
): ReleaseGroupSearchResult[] | undefined {
	const groups = asRecord(body)["release-groups"];
	return Array.isArray(groups)
		? groups.map(parseResult).filter((result) => result !== undefined)
		: undefined;
}

function isSameArtist(
	result: ReleaseGroupSearchResult,
	artists: string[],
): boolean {
	const tagged = new Set(artists.map(fold));
	const credited = new Set(result.creditNames.map(fold));
	return (
		// With several tagged artists, a solo credit would match on one of them.
		(tagged.size === 1 && tagged.has(fold(result.creditPhrase))) ||
		(tagged.size === credited.size &&
			[...tagged].every((artist) => credited.has(artist)))
	);
}

const isPlainAlbum = (result: ReleaseGroupSearchResult) =>
	result.primaryType === "Album" && result.secondaryTypes.length === 0;

/** The groups that are certainly the album, plain albums first. */
export function selectReleaseGroupIds(
	results: ReleaseGroupSearchResult[],
	identity: AlbumName,
): string[] {
	const byArtist = results.filter((result) =>
		isSameArtist(result, identity.artists),
	);
	const titled = (title: string) =>
		byArtist.filter((result) => fold(result.title) === fold(title));
	let matches = titled(identity.album);
	const stripped = stripEditionNote(identity.album);
	if (matches.length === 0 && stripped !== undefined) {
		matches = titled(stripped);
	}
	return [...matches]
		.sort((a, b) => Number(isPlainAlbum(b)) - Number(isPlainAlbum(a)))
		.slice(0, MAX_CANDIDATES)
		.map((result) => result.id);
}
