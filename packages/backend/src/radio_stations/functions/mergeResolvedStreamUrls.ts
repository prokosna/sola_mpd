import { MAX_RESOLVED_STREAM_URLS } from "../const/resolvedStreamUrls.js";

/** Newest first: the current resolution, then the previously stored rest. */
export function mergeResolvedStreamUrls(
	stored: string[],
	resolved: string[],
): string[] {
	return [...new Set([...resolved, ...stored])].slice(
		0,
		MAX_RESOLVED_STREAM_URLS,
	);
}
