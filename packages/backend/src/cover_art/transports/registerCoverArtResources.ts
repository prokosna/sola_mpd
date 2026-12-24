import { RESOURCE_COVER_ART } from "@sola_mpd/shared/src/const/resources.js";
import type { ConfigRepositories } from "../../configs/repositories/ConfigRepository.js";
import type { ResourceServer } from "../../lib/resources/ResourceServer.js";
import {
	findCoverArt,
	UnknownCoverArtProfileError,
} from "../application/findCoverArt.js";
import type { CoverArtCache } from "../repositories/CoverArtCache.js";
import type { CoverArtSource } from "../services/CoverArtSource.js";

export function registerCoverArtResources(
	server: ResourceServer,
	deps: {
		configRepositories: Pick<ConfigRepositories, "mpdProfileState">;
		coverArtCache: CoverArtCache;
		coverArtSources: CoverArtSource[];
	},
): void {
	server.handle(RESOURCE_COVER_ART, async ({ params }) => {
		const profileName = params.get("profile");
		const path = params.get("path");
		const version = params.get("v");
		if (!profileName || !path || !version) {
			return { status: 400, cacheControl: "no-store" };
		}

		try {
			const coverArt = await findCoverArt({
				profileName,
				path,
				version,
				mpdProfileStateRepository: deps.configRepositories.mpdProfileState,
				coverArtCache: deps.coverArtCache,
				coverArtSources: deps.coverArtSources,
			});
			if (coverArt === undefined) {
				// Not a 404: browsers log one as a console error for every such song.
				return { status: 204, cacheControl: "private, max-age=3600" };
			}
			return {
				status: 200,
				body: coverArt.data,
				contentType: coverArt.mimeType,
				// The URL is versioned by `v`.
				cacheControl: "private, max-age=31536000, immutable",
			};
		} catch (err) {
			if (err instanceof UnknownCoverArtProfileError) {
				return { status: 404, cacheControl: "no-store" };
			}
			console.error("Failed to serve cover art:", err);
			return { status: 500, cacheControl: "no-store" };
		}
	});
}
