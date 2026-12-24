import { normalizeStreamUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";

import { findRadioStation } from "./findRadioStation.js";
import { mergeResolvedStreamUrls } from "./mergeResolvedStreamUrls.js";

/** "unchanged" also when the station was removed or re-pointed meanwhile. */
export function recordResolvedStreamUrls(
	current: RadioStations,
	stationId: string,
	registeredUrl: string,
	resolved: string[],
): RadioStations | "unchanged" {
	const station = findRadioStation(current, stationId);
	if (
		station === undefined ||
		normalizeStreamUrl(station.url) !== normalizeStreamUrl(registeredUrl)
	) {
		return "unchanged";
	}
	const stored = new Set(station.resolvedStreamUrls);
	const merged = mergeResolvedStreamUrls(station.resolvedStreamUrls, resolved);
	if (merged.length === stored.size && merged.every((url) => stored.has(url))) {
		return "unchanged";
	}
	return {
		...current,
		stations: current.stations.map((other) =>
			other === station ? { ...station, resolvedStreamUrls: merged } : other,
		),
	};
}
