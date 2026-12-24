import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

export type RadioStationInput = {
	name: string;
	url: string;
};

// Every operation resolves to the full list in display order, and rejects with
// the backend's error message.
export interface RadioStationService {
	list: () => Promise<RadioStation[]>;
	add: (input: RadioStationInput) => Promise<RadioStation[]>;
	update: (id: string, input: RadioStationInput) => Promise<RadioStation[]>;
	remove: (id: string) => Promise<RadioStation[]>;
	move: (id: string, toIndex: number) => Promise<RadioStation[]>;
}
