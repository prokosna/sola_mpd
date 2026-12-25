import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

export type RadioStationOutput = {
	id: string;
	name: string;
	url: string;
};

export function radioStationToOutput(
	station: RadioStation,
): RadioStationOutput {
	return { id: station.id, name: station.name, url: station.url };
}
