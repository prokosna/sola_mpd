import { normalizeStreamUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";

import { findRadioStation } from "./findRadioStation.js";

/** The stored station, unless it was removed or re-pointed since it was queued. */
export function selectQueuedStation(
	current: RadioStations,
	queued: RadioStation,
): RadioStation {
	const stored = findRadioStation(current, queued.id);
	return stored !== undefined &&
		normalizeStreamUrl(stored.url) === normalizeStreamUrl(queued.url)
		? stored
		: queued;
}
