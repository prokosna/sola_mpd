import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import {
	moveRadioStation,
	type RadioStationsChange,
} from "../functions/radioStationsOperations.js";

export const moveRadioStationUseCase = (
	repository: ConfigRepository<RadioStations>,
	id: string,
	toIndex: number,
): RadioStationsChange => {
	const change = moveRadioStation(repository.get(), id, toIndex);
	if (change.ok) {
		repository.update(change.value);
	}
	return change;
};
