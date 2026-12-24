import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

export type RadioStationInput = {
	name: string;
	url: string;
};

// The list operations resolve to the full list in display order; playback ones
// to the station. All reject with the backend's error message.
export interface RadioStationService {
	list: () => Promise<RadioStation[]>;
	add: (input: RadioStationInput) => Promise<RadioStation[]>;
	update: (id: string, input: RadioStationInput) => Promise<RadioStation[]>;
	remove: (id: string) => Promise<RadioStation[]>;
	move: (id: string, toIndex: number) => Promise<RadioStation[]>;
	play: (stationId: string, profileName: string) => Promise<RadioStation>;
	enqueue: (stationId: string, profileName: string) => Promise<RadioStation>;
}
