import type { HttpClient } from "../../lib/http/HttpClient.js";
import { detectWebImageMimeType } from "../functions/coverArtFunctions.js";
import type { AlbumRef, CoverArt } from "../types/coverArt.js";
import type { AlbumCoverSource } from "./AlbumCoverSource.js";

const MAX_BYTES = 4 * 1024 * 1024;
// The archive redirects to the Internet Archive and its mirrors.
const ALLOWED_HOSTS = ["coverartarchive.org", "archive.org", ".archive.org"];

export class AlbumCoverSourceCoverArtArchive implements AlbumCoverSource {
	constructor(private readonly httpClient: HttpClient) {}

	async findFrontCover(
		{ kind, id }: AlbumRef,
		options: { isStillWanted?: () => boolean } = {},
	): Promise<CoverArt | undefined> {
		const response = await this.httpClient.get(
			`https://coverartarchive.org/${kind}/${encodeURIComponent(id)}/front-500`,
			{
				maxBytes: MAX_BYTES,
				allowedHosts: ALLOWED_HOSTS,
				isStillWanted: options.isStillWanted,
			},
		);
		if (response.status === 404) {
			return undefined;
		}
		if (response.status !== 200) {
			throw new Error(`Cover Art Archive answered ${response.status}`);
		}
		const mimeType = detectWebImageMimeType(response.body);
		if (mimeType === undefined) {
			throw new Error("Cover Art Archive did not answer with an image");
		}
		return { data: response.body, mimeType };
	}
}
