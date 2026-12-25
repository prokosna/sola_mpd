import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { LoadingCache } from "../../lib/cache/LoadingCache.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { WorkspaceSettingsReader } from "../../workspace_settings/repositories/WorkspaceSettingsRepository.js";
import { toAlbumIdentity } from "../functions/albumIdentity.js";
import {
	albumNameKey,
	albumRefKey,
	searchableAlbumName,
	taggedAlbumRefs,
	webLookupMaxAgeMs,
} from "../functions/webCoverArtRules.js";
import type { AlbumCoverSource } from "../services/AlbumCoverSource.js";
import type { ReleaseGroupCatalog } from "../services/ReleaseGroupCatalog.js";
import type { AlbumName, AlbumRef, CoverArt } from "../types/coverArt.js";

export type WebCoverArtDependencies = {
	mpdClient: Pick<MpdClient, "readSongTags">;
	albumCoverSource: AlbumCoverSource;
	albumCoverCache: LoadingCache<CoverArt | undefined>;
	releaseGroupCatalog: ReleaseGroupCatalog;
	releaseGroupIdsCache: LoadingCache<string[]>;
	workspaceSettings: WorkspaceSettingsReader;
};

/**
 * Looks for the cover of the song's album on the web. Rejects when nothing was
 * found and some lookup failed. Sends nothing while web sources are off.
 */
export async function findWebCoverArt({
	profile,
	path,
	mpdClient,
	albumCoverSource,
	albumCoverCache,
	releaseGroupCatalog,
	releaseGroupIdsCache,
	workspaceSettings,
}: WebCoverArtDependencies & {
	profile: MpdProfile;
	path: string;
}): Promise<CoverArt | undefined> {
	const isEnabled = () =>
		workspaceSettings.get().coverArt?.webSourcesEnabled === true;
	if (!isEnabled()) {
		return undefined;
	}
	const tags = await mpdClient.readSongTags(profile, path);
	if (tags === undefined) {
		return undefined;
	}
	const identity = toAlbumIdentity(tags);
	const errors: unknown[] = [];
	const tried = new Set<string>();

	const attempt = async <T>(lookUp: () => Promise<T>) => {
		try {
			return await lookUp();
		} catch (err) {
			console.warn(`Failed to look up web cover art for ${path}:`, err);
			errors.push(err);
			return undefined;
		}
	};
	const findFirst = async (albums: AlbumRef[]) => {
		for (const album of albums) {
			const key = albumRefKey(album);
			if (!isEnabled() || tried.has(key)) {
				continue;
			}
			tried.add(key);
			const coverArt = await attempt(() =>
				albumCoverCache.getOrLoad(key, async () => {
					const value = await albumCoverSource.findFrontCover(album, {
						isStillWanted: isEnabled,
					});
					return { value, maxAgeMs: webLookupMaxAgeMs(value !== undefined) };
				}),
			);
			if (coverArt !== undefined) {
				return coverArt;
			}
		}
		return undefined;
	};
	const search = async (name: AlbumName, contact: string) => {
		const isStillWanted = () =>
			isEnabled() &&
			workspaceSettings.get().coverArt?.musicbrainzContact === contact;
		const ids = await attempt(() =>
			releaseGroupIdsCache.getOrLoad(albumNameKey(name), async () => {
				const value = await releaseGroupCatalog.findReleaseGroupIds(
					name,
					contact,
					{ isStillWanted },
				);
				return { value, maxAgeMs: webLookupMaxAgeMs(value.length > 0) };
			}),
		);
		return (ids ?? []).map((id): AlbumRef => ({ kind: "release-group", id }));
	};

	let coverArt = await findFirst(taggedAlbumRefs(identity));
	if (coverArt === undefined) {
		const name = searchableAlbumName(identity);
		const contact = workspaceSettings.get().coverArt?.musicbrainzContact;
		if (name !== undefined && contact && isEnabled()) {
			coverArt = await findFirst(await search(name, contact));
		}
	}
	// Switching web sources off mid-way is an answer, not a failure.
	if (!isEnabled()) {
		return undefined;
	}
	if (coverArt === undefined && errors.length > 0) {
		throw new AggregateError(errors, `Web cover art lookup failed for ${path}`);
	}
	return coverArt;
}
