import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";

export function findRadioStation(
	current: RadioStations,
	id: string,
): RadioStation | undefined {
	return current.stations.find((station) => station.id === id);
}
