import {
	isPlaylistUrl,
	normalizeStreamUrl,
} from "@sola_mpd/shared/src/functions/radioStation.js";

import { MAX_RESOLVED_STREAM_URL_LENGTH } from "../const/resolvedStreamUrls.js";

/**
 * The playable streams among a remote playlist's entries. MPD has already
 * resolved relative ones; what is still relative, `load` would drop as well.
 */
export function selectStreamUrls(entries: string[]): string[] {
	const urls = entries.flatMap((entry) => {
		const url = normalizeStreamUrl(entry);
		return url !== undefined &&
			url.length <= MAX_RESOLVED_STREAM_URL_LENGTH &&
			!isPlaylistUrl(url)
			? [url]
			: [];
	});
	return [...new Set(urls)];
}
