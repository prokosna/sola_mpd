import type { RadioStations } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";

export const listRadioStationsUseCase = (
	repository: ConfigRepository<RadioStations>,
): RadioStations => {
	return repository.get();
};
