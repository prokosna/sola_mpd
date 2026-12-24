import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import {
	moveRadioStation,
	type RadioStationsChange,
} from "../functions/radioStationsOperations.js";
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

export const moveRadioStationUseCase = (
	repository: ConfigRepository<RadioStations>,
	notifier: RadioStationsChangeNotifier,
	id: string,
	toIndex: number,
): RadioStationsChange => {
	const change = moveRadioStation(repository.get(), id, toIndex);
	if (change.ok) {
		repository.update(change.value);
		notifier.changed();
	}
	return change;
};
