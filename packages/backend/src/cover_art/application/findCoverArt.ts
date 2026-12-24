import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import { findMpdProfile } from "../../mpd/functions/findMpdProfile.js";
import { coverArtCacheKey } from "../functions/coverArtFunctions.js";
import type { CoverArtCache } from "../repositories/CoverArtCache.js";
import type { CoverArtSource } from "../services/CoverArtSource.js";
import type { CoverArt } from "../types/coverArt.js";

export class UnknownCoverArtProfileError extends Error {}

export async function findCoverArt(input: {
	profileName: string;
	path: string;
	version: string;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	coverArtCache: CoverArtCache;
	coverArtSources: CoverArtSource[];
}): Promise<CoverArt | undefined> {
	const { path, coverArtCache } = input;
	const profile = findMpdProfile(
		input.mpdProfileStateRepository.get(),
		input.profileName,
	);
	if (profile === undefined) {
		throw new UnknownCoverArtProfileError(
			`Unknown MPD profile: ${input.profileName}`,
		);
	}

	const key = coverArtCacheKey(profile, path, input.version);
	const cached = coverArtCache.get(key);
	if (cached !== undefined) {
		return cached.coverArt;
	}

	const errors: unknown[] = [];
	for (const source of input.coverArtSources) {
		try {
			const coverArt = await source.find({ profile, path });
			if (coverArt !== undefined) {
				coverArtCache.set(key, { coverArt });
				return coverArt;
			}
		} catch (err) {
			console.warn(`Failed to look up cover art for ${path}:`, err);
			errors.push(err);
		}
	}
	if (errors.length > 0) {
		throw new AggregateError(errors, `Cover art lookup failed for ${path}`);
	}
	coverArtCache.set(key, {});
	return undefined;
}
