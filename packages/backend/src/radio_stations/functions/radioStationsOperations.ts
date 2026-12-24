import { create } from "@bufbuild/protobuf";
import {
	normalizeStreamUrl,
	validateRadioStationInput,
} from "@sola_mpd/shared/src/functions/radioStation.js";
import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { RadioStationSchema } from "@sola_mpd/shared/src/models/radio_station_pb.js";

export type RadioStationsChange =
	| { ok: true; value: RadioStations }
	| { ok: false; message: string };

type RadioStationInput = { name: string; url: string };

const changed = (
	current: RadioStations,
	stations: RadioStation[],
): RadioStationsChange => ({ ok: true, value: { ...current, stations } });

const rejected = (message: string): RadioStationsChange => ({
	ok: false,
	message,
});

const notFound = (id: string): RadioStationsChange =>
	rejected(`Radio station not found: ${id}`);

function toStation(
	id: string,
	input: RadioStationInput,
	existing: RadioStation[],
	editingId?: string,
): { station: RadioStation } | { message: string } {
	const errors = validateRadioStationInput(input, existing, editingId);
	const url = normalizeStreamUrl(input.url);
	if (errors.length > 0 || url === undefined) {
		return { message: errors.join(" ") };
	}
	return {
		station: create(RadioStationSchema, { id, name: input.name.trim(), url }),
	};
}

export function addRadioStation(
	current: RadioStations,
	id: string,
	input: RadioStationInput,
): RadioStationsChange {
	const result = toStation(id, input, current.stations);
	if ("message" in result) {
		return rejected(result.message);
	}
	return changed(current, [...current.stations, result.station]);
}

export function updateRadioStation(
	current: RadioStations,
	id: string,
	input: RadioStationInput,
): RadioStationsChange {
	const previous = current.stations.find((station) => station.id === id);
	if (previous === undefined) {
		return notFound(id);
	}
	const result = toStation(id, input, current.stations, id);
	if ("message" in result) {
		return rejected(result.message);
	}
	const updated =
		normalizeStreamUrl(previous.url) === result.station.url
			? {
					...result.station,
					resolvedStreamUrls: previous.resolvedStreamUrls,
				}
			: result.station;
	return changed(
		current,
		current.stations.map((station) =>
			station === previous ? updated : station,
		),
	);
}

export function removeRadioStation(
	current: RadioStations,
	id: string,
): RadioStationsChange {
	const stations = current.stations.filter((station) => station.id !== id);
	if (stations.length === current.stations.length) {
		return notFound(id);
	}
	return changed(current, stations);
}

export function moveRadioStation(
	current: RadioStations,
	id: string,
	toIndex: number,
): RadioStationsChange {
	const moved = current.stations.find((station) => station.id === id);
	if (moved === undefined) {
		return notFound(id);
	}
	const stations = current.stations.filter((station) => station !== moved);
	stations.splice(Math.min(Math.max(toIndex, 0), stations.length), 0, moved);
	return changed(current, stations);
}
