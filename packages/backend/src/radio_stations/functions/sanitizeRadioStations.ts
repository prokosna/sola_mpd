import {
	normalizeStreamUrl,
	validateRadioStationInput,
} from "@sola_mpd/shared/src/functions/radioStation.js";
import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";

import { mergeResolvedStreamUrls } from "./mergeResolvedStreamUrls.js";
import { selectStreamUrls } from "./selectStreamUrls.js";

/** Holds stored rows to the write path's rules; the first of duplicates wins. */
export function sanitizeRadioStations(stored: RadioStations): {
	document: RadioStations;
	problems: string[];
} {
	const stations: RadioStation[] = [];
	const problems: string[] = [];
	for (const station of stored.stations) {
		const errors = validateRadioStationInput(station, stations);
		if (station.id === "") {
			errors.push("ID is required.");
		} else if (stations.some((kept) => kept.id === station.id)) {
			errors.push("ID is already used by another station.");
		}
		const url = normalizeStreamUrl(station.url);
		if (errors.length > 0 || url === undefined) {
			problems.push(describeDropped(station, errors));
			continue;
		}
		// The raw text of a URL that parses can still hold newlines, and it goes to MPD.
		stations.push({
			...station,
			name: station.name.trim(),
			url,
			resolvedStreamUrls: mergeResolvedStreamUrls(
				selectStreamUrls(station.resolvedStreamUrls),
				[],
			),
		});
	}
	return { document: { ...stored, stations }, problems };
}

function describeDropped(station: RadioStation, errors: string[]): string {
	const name = JSON.stringify(maskCredentials(station.name));
	const id = JSON.stringify(maskCredentials(station.id));
	return `Ignored radio station ${name} (id ${id}): ${errors.map(maskCredentials).join(" ")}`;
}

// A hand edit can put a URL with credentials into any field.
function maskCredentials(text: string): string {
	return text.replace(/\/\/[^/\r\n]*@/g, "//***@");
}
