import { coverArtPolicyTag } from "@sola_mpd/shared/src/functions/coverArtPolicy.js";
import { isStreamUri } from "@sola_mpd/shared/src/functions/stream.js";
import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { LoadingCache } from "../../lib/cache/LoadingCache.js";
import { findMpdProfile } from "../../mpd/functions/findMpdProfile.js";
import { coverArtCacheKey } from "../functions/coverArtFunctions.js";
import type { SongCoverArtSource } from "../services/SongCoverArtSource.js";
import type { CoverArt, CoverArtLookup } from "../types/coverArt.js";
import {
	findWebCoverArt,
	type WebCoverArtDependencies,
} from "./findWebCoverArt.js";

export class UnknownCoverArtProfileError extends Error {}

export type CoverArtDependencies = WebCoverArtDependencies & {
	songCoverArtSource: SongCoverArtSource;
	songCoverArtCache: LoadingCache<CoverArt | undefined>;
};

export async function findCoverArt(
	input: CoverArtDependencies & {
		profileName: string;
		path: string;
		version: string;
		expectedPolicyTag?: string;
		mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	},
): Promise<CoverArtLookup> {
	const { path, songCoverArtSource, workspaceSettings } = input;
	const profile = findMpdProfile(
		input.mpdProfileStateRepository.get(),
		input.profileName,
	);
	if (profile === undefined) {
		throw new UnknownCoverArtProfileError(
			`Unknown MPD profile: ${input.profileName}`,
		);
	}
	// Read last, so that it tells the policy the answer was made under.
	const isPolicyCurrent = () =>
		input.expectedPolicyTag ===
		coverArtPolicyTag(workspaceSettings.get().coverArt);
	if (isStreamUri(path)) {
		return { isPolicyCurrent: isPolicyCurrent() };
	}

	const local = await input.songCoverArtCache.getOrLoad(
		coverArtCacheKey(profile, path, input.version),
		async () => ({
			value: await songCoverArtSource.find({ profile, path }),
		}),
	);
	if (local !== undefined) {
		return {
			coverArt: local,
			origin: "local",
			isPolicyCurrent: isPolicyCurrent(),
		};
	}

	const web = await findWebCoverArt({ ...input, profile, path });
	return web === undefined
		? { isPolicyCurrent: isPolicyCurrent() }
		: { coverArt: web, origin: "web", isPolicyCurrent: isPolicyCurrent() };
}
