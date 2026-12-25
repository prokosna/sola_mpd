import type { HttpClient } from "../../lib/http/HttpClient.js";
import {
	buildReleaseGroupQuery,
	parseReleaseGroupSearch,
	selectReleaseGroupIds,
} from "../functions/releaseGroupSearch.js";
import type { AlbumName } from "../types/coverArt.js";
import type { ReleaseGroupCatalog } from "./ReleaseGroupCatalog.js";

const HOST = "musicbrainz.org";
const MAX_BYTES = 1024 * 1024;
// MusicBrainz asks for a way to reach the application's maintainers.
const PROJECT_URL = "https://github.com/prokosna/sola_mpd";

export class ReleaseGroupCatalogMusicBrainz implements ReleaseGroupCatalog {
	constructor(
		private readonly httpClient: HttpClient,
		private readonly appVersion: string,
	) {}

	async findReleaseGroupIds(
		album: AlbumName,
		options: { isStillWanted?: () => boolean } = {},
	): Promise<string[]> {
		const params = new URLSearchParams({
			query: buildReleaseGroupQuery(album),
			fmt: "json",
			limit: "10",
		});
		const response = await this.httpClient.get(
			`https://${HOST}/ws/2/release-group?${params}`,
			{
				headers: {
					Accept: "application/json",
					"User-Agent": `sola_mpd/${this.appVersion} ( ${PROJECT_URL} )`,
				},
				maxBytes: MAX_BYTES,
				allowedHosts: [HOST],
				isStillWanted: options.isStillWanted,
			},
		);
		if (response.status !== 200) {
			throw new Error(`MusicBrainz answered ${response.status}`);
		}
		const results = parseReleaseGroupSearch(
			JSON.parse(new TextDecoder().decode(response.body)),
		);
		if (results === undefined) {
			throw new Error("Unexpected response from MusicBrainz");
		}
		return selectReleaseGroupIds(results, album);
	}
}
