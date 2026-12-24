import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type { IdGenerator } from "../../lib/id_generator/IdGenerator.js";
import {
	addRadioStation,
	type RadioStationsChange,
} from "../functions/radioStationsOperations.js";
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

export const addRadioStationUseCase = (
	repository: ConfigRepository<RadioStations>,
	notifier: RadioStationsChangeNotifier,
	idGenerator: IdGenerator,
	input: { name: string; url: string },
): RadioStationsChange => {
	const change = addRadioStation(
		repository.get(),
		idGenerator.generate(),
		input,
	);
	if (change.ok) {
		repository.update(change.value);
		notifier.changed();
	}
	return change;
};
