import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import {
	type RadioStationsChange,
	updateRadioStation,
} from "../functions/radioStationsOperations.js";
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

export const updateRadioStationUseCase = (
	repository: ConfigRepository<RadioStations>,
	notifier: RadioStationsChangeNotifier,
	id: string,
	input: { name: string; url: string },
): RadioStationsChange => {
	const change = updateRadioStation(repository.get(), id, input);
	if (change.ok) {
		repository.update(change.value);
		notifier.changed();
	}
	return change;
};
