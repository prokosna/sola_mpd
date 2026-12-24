import type { RadioStation } from "../models/radio_station_pb.js";

const MAX_NAME_LENGTH = 200;

export const MAX_RESOLVED_STREAM_URLS = 16;
export const MAX_RESOLVED_STREAM_URL_LENGTH = 2048;

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

// MPD cannot `add` these, only `load` them. .m3u8 (HLS) is a stream, not a list.
const PLAYLIST_PATH_RE = /\.(pls|m3u|xspf|asx)$/i;

export function isPlaylistUrl(url: string): boolean {
	const normalized = normalizeStreamUrl(url);
	return (
		normalized !== undefined &&
		PLAYLIST_PATH_RE.test(new URL(normalized).pathname)
	);
}

export function normalizeStreamUrl(url: string): string | undefined {
	let parsed: URL;
	try {
		parsed = new URL(url.trim());
	} catch {
		return undefined;
	}
	return ALLOWED_PROTOCOLS.has(parsed.protocol) ? parsed.href : undefined;
}

/** Matches the registered URL only. */
export function findRadioStationByUrl(
	url: string,
	stations: RadioStation[],
): RadioStation | undefined {
	const normalized = normalizeStreamUrl(url);
	if (normalized === undefined) {
		return undefined;
	}
	return stations.find(
		(station) => normalizeStreamUrl(station.url) === normalized,
	);
}

/**
 * The station a queued URI belongs to. A registered URL wins over another
 * station's resolved mirror.
 */
export function findRadioStationForUri(
	uri: string,
	stations: RadioStation[],
): RadioStation | undefined {
	const normalized = normalizeStreamUrl(uri);
	if (normalized === undefined) {
		return undefined;
	}
	return (
		findRadioStationByUrl(normalized, stations) ??
		stations.find((station) =>
			station.resolvedStreamUrls.some(
				(url) => normalizeStreamUrl(url) === normalized,
			),
		)
	);
}

export function validateRadioStationInput(
	input: { name: string; url: string },
	existing: RadioStation[],
	editingId?: string,
): string[] {
	const errors: string[] = [];

	const name = input.name.trim();
	if (name === "") {
		errors.push("Name is required.");
	} else if (name.length > MAX_NAME_LENGTH) {
		errors.push(`Name must be at most ${MAX_NAME_LENGTH} characters.`);
	}

	if (normalizeStreamUrl(input.url) === undefined) {
		errors.push("URL must be a valid http or https address.");
	} else {
		const duplicate = findRadioStationByUrl(
			input.url,
			existing.filter((station) => station.id !== editingId),
		);
		if (duplicate !== undefined) {
			errors.push(`URL is already registered as "${duplicate.name}".`);
		}
	}

	return errors;
}
