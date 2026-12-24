import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import {
	type RadioStationsChange,
	removeRadioStation,
} from "../functions/radioStationsOperations.js";
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

export const removeRadioStationUseCase = (
	repository: ConfigRepository<RadioStations>,
	notifier: RadioStationsChangeNotifier,
	id: string,
): RadioStationsChange => {
	const change = removeRadioStation(repository.get(), id);
	if (change.ok) {
		repository.update(change.value);
		notifier.changed();
	}
	return change;
};
