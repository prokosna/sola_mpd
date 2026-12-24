import { isStreamUri } from "@sola_mpd/shared/src/functions/stream.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { MpdPicture } from "../../mpd/types/mpdPicture.js";
import { resolveCoverArtMimeType } from "../functions/coverArtFunctions.js";
import type { CoverArt, CoverArtQuery } from "../types/coverArt.js";
import type { CoverArtSource } from "./CoverArtSource.js";

function toCoverArt(picture: MpdPicture | undefined): CoverArt | undefined {
	if (picture === undefined) {
		return undefined;
	}
	const mimeType = resolveCoverArtMimeType(picture.data, picture.mimeType);
	return mimeType === undefined ? undefined : { data: picture.data, mimeType };
}

export class CoverArtSourceMpdClient implements CoverArtSource {
	readonly kind = "local";

	constructor(private readonly mpdClient: MpdClient) {}

	async find({ profile, path }: CoverArtQuery): Promise<CoverArt | undefined> {
		if (isStreamUri(path)) {
			return undefined;
		}
		return (
			toCoverArt(await this.mpdClient.readEmbeddedPicture(profile, path)) ??
			toCoverArt(await this.mpdClient.readFolderPicture(profile, path))
		);
	}
}
